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

// Regression: the API must actually receive the conversation context. A mocked
// fetch that ignores the body hid a bug where streamInto read stale state and
// sent an empty messages array. This mock echoes what it received.
function echoFetch() {
  return vi.fn(async (_url: string, init: RequestInit) => {
    const { messages } = JSON.parse(init.body as string) as {
      messages: { role: string; content: string }[]
    }
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')
    return new Response(mockStream(`ECHO:${lastUser?.content ?? 'NONE'}`))
  })
}

test('ask() sends the question as context to the API', async () => {
  vi.stubGlobal('fetch', echoFetch())
  const { result } = renderHook(() => useConversation())
  await act(async () => {
    await result.current.ask('Why is the sky blue?')
  })
  const id = result.current.order[0]
  await waitFor(() => {
    expect(result.current.nodes[id].answer).toBe('ECHO:Why is the sky blue?')
  })
})

test('askFollowUp() sends the parent answer in the context chain', async () => {
  const fetchMock = echoFetch()
  vi.stubGlobal('fetch', fetchMock)
  const { result } = renderHook(() => useConversation())
  let parentId = ''
  await act(async () => {
    parentId = await result.current.ask('Root question')
  })
  await act(async () => {
    await result.current.askFollowUp(parentId, 'Child question')
  })
  // The second request must include the root Q + its (streamed) answer + child Q.
  const secondCallBody = JSON.parse(
    (fetchMock.mock.calls[1][1] as RequestInit).body as string,
  )
  expect(secondCallBody.messages).toEqual([
    { role: 'user', content: 'Root question' },
    { role: 'assistant', content: 'ECHO:Root question' },
    { role: 'user', content: 'Child question' },
  ])
})

test('a non-ok response marks the column as error with the message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('DeepSeek error (401): bad key', { status: 401 })),
  )
  const { result } = renderHook(() => useConversation())
  await act(async () => {
    await result.current.ask('hi')
  })
  const id = result.current.order[0]
  await waitFor(() => {
    expect(result.current.nodes[id].status).toBe('error')
    expect(result.current.nodes[id].answer).toContain('bad key')
  })
})

test('seeds from initial state and notifies onChange on mutation', async () => {
  const onChange = vi.fn()
  const seeded = { nodes: {}, rootIds: [], childIds: {} }
  const { result } = renderHook(() => useConversation(seeded, onChange))
  await act(async () => {
    await result.current.ask('Seeded?')
  })
  // onChange received a state that contains the new root.
  const last = onChange.mock.calls.at(-1)?.[0]
  expect(Object.values(last.nodes)[0]).toMatchObject({ question: 'Seeded?' })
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
