import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useConversation } from './useConversation'

function mockStream(text: string) {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(encoder.encode(text))
      c.close()
    },
  })
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(mockStream('STREAMED ANSWER'))),
  )
})
afterEach(() => vi.unstubAllGlobals())

test('ask() creates a root and fills its answer from the stream', async () => {
  const { result } = renderHook(() => useConversation())
  await act(async () => {
    await result.current.ask('Why blue?')
  })
  const order = result.current.order
  expect(order).toHaveLength(1)
  const node = result.current.nodes[order[0]]
  expect(node.question).toBe('Why blue?')
  await waitFor(() => {
    expect(result.current.nodes[order[0]].answer).toBe('STREAMED ANSWER')
    expect(result.current.nodes[order[0]].status).toBe('done')
  })
})

test('askFollowUp() creates a child of the given parent', async () => {
  const { result } = renderHook(() => useConversation())
  let parentId = ''
  await act(async () => {
    parentId = await result.current.ask('Root')
  })
  await act(async () => {
    await result.current.askFollowUp(parentId, 'Follow-up')
  })
  expect(result.current.order).toHaveLength(2)
  const childId = result.current.order[1]
  expect(result.current.nodes[childId].parentId).toBe(parentId)
})
