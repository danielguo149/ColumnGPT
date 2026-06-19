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

let counter = 0
function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  counter += 1
  return `id-${counter}`
}

export function useConversation() {
  const [state, setState] = useState<ConvState>(() => createState())
  const stateRef = useRef(state)
  stateRef.current = state

  const streamInto = useCallback(async (id: string) => {
    const messages = buildMessages(stateRef.current, id)
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      })
      if (!res.ok || !res.body) throw new Error(`bad response ${res.status}`)
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let acc = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        acc += decoder.decode(value, { stream: true })
        setState((s) => setAnswer(s, id, acc, 'streaming').state)
      }
      setState((s) => setAnswer(s, id, acc, 'done').state)
    } catch {
      setState((s) =>
        setAnswer(s, id, 'Something went wrong. Try again.', 'error').state,
      )
    }
  }, [])

  const ask = useCallback(
    async (question: string): Promise<string> => {
      const id = newId()
      setState((s) => addRoot(s, id, question).state)
      await streamInto(id)
      return id
    },
    [streamInto],
  )

  const askFollowUp = useCallback(
    async (parentId: string, question: string): Promise<string> => {
      const id = newId()
      setState((s) => addChild(s, id, parentId, question).state)
      await streamInto(id)
      return id
    },
    [streamInto],
  )

  return {
    nodes: state.nodes,
    order: flattenOrder(state),
    ask,
    askFollowUp,
  }
}
