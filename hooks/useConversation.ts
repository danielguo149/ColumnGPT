'use client'

import { useCallback, useRef, useState } from 'react'
import {
  addChild,
  addRoot,
  buildMessages,
  createState,
  flattenOrder,
  setAnswer,
  type ConvState,
} from '@/lib/conversation'
import { loadSettings } from '@/lib/settings'

let counter = 0
function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  counter += 1
  return `id-${counter}`
}

export function useConversation(
  initial?: ConvState,
  onChange?: (state: ConvState) => void,
) {
  const [state, setState] = useState<ConvState>(() => initial ?? createState())
  // The most recently created node — the canvas scrolls it into view and
  // focuses its input so you can keep typing where the new column appeared.
  const [latestId, setLatestId] = useState<string | null>(null)
  // stateRef is the authoritative, synchronously-updated copy. We can't rely on
  // React's async state for buildMessages: ask() schedules a setState and then
  // immediately calls streamInto in the same tick, before any re-render syncs a
  // ref. So every mutation goes through apply(), which updates the ref first
  // (so buildMessages sees the new node + prior answers) and then renders.
  const stateRef = useRef(state)
  // Keep the latest onChange without re-creating callbacks each render.
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const apply = useCallback((fn: (s: ConvState) => ConvState) => {
    const next = fn(stateRef.current)
    stateRef.current = next
    setState(next)
    onChangeRef.current?.(next) // persist into the active board
  }, [])

  const streamInto = useCallback(
    async (id: string) => {
      const messages = buildMessages(stateRef.current, id)
      const settings = loadSettings()
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      if (settings.apiKey) headers['x-api-key'] = settings.apiKey
      try {
        const res = await fetch('/api/ask', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            messages,
            model: settings.model,
            systemPrompt: settings.systemPrompt,
            displayName: settings.displayName,
          }),
        })
        if (!res.body) throw new Error(`bad response ${res.status}`)
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let acc = ''
        for (;;) {
          const { done, value } = await reader.read()
          if (done) break
          acc += decoder.decode(value, { stream: true })
          // While streaming, show progress; an error body (non-ok) still streams
          // its text, then settles into the error state below.
          apply((s) => setAnswer(s, id, acc, 'streaming').state)
        }
        // The route propagates the upstream status, so a non-ok response means
        // the accumulated text is an error message — render it as an error.
        apply((s) => setAnswer(s, id, acc, res.ok ? 'done' : 'error').state)
      } catch {
        apply((s) => setAnswer(s, id, 'Something went wrong. Try again.', 'error').state)
      }
    },
    [apply],
  )

  const ask = useCallback(
    async (question: string): Promise<string> => {
      const id = newId()
      apply((s) => addRoot(s, id, question).state)
      setLatestId(id)
      await streamInto(id)
      return id
    },
    [apply, streamInto],
  )

  const askFollowUp = useCallback(
    async (parentId: string, question: string): Promise<string> => {
      const id = newId()
      apply((s) => addChild(s, id, parentId, question).state)
      setLatestId(id)
      await streamInto(id)
      return id
    },
    [apply, streamInto],
  )

  return {
    nodes: state.nodes,
    order: flattenOrder(state),
    latestId,
    ask,
    askFollowUp,
  }
}
