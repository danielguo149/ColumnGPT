import { afterEach, expect, test, vi } from 'vitest'
import { POST } from './route'

async function readAll(res: Response): Promise<string> {
  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let out = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    out += decoder.decode(value)
  }
  return out
}

test('POST returns a streamed non-empty text body', async () => {
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Why is the sky blue?' }],
    }),
  })
  const res = await POST(req)
  expect(res.status).toBe(200)
  const text = await readAll(res)
  expect(text.length).toBeGreaterThan(0)
})

test('POST echoes the last user question into the stubbed answer', async () => {
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'quantum entanglement' }],
    }),
  })
  const res = await POST(req)
  const text = await readAll(res)
  expect(text).toContain('quantum entanglement')
})

// --- DeepSeek path (when an API key is present) ---

afterEach(() => vi.unstubAllGlobals())

function sseStream(chunks: string[]) {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(c) {
      for (const text of chunks) {
        c.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`,
          ),
        )
      }
      c.enqueue(encoder.encode('data: [DONE]\n\n'))
      c.close()
    },
  })
}

test('with an API key, POST proxies DeepSeek and emits delta.content text', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(sseStream(['Hello', ', ', 'world']))),
  )
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    headers: { 'x-api-key': 'sk-test' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'hi' }],
      model: 'deepseek-chat',
    }),
  })
  const res = await POST(req)
  expect(await readAll(res)).toBe('Hello, world')
})

test('upstream auth failure propagates the status and a helpful message', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({ error: { message: 'Authentication Fails' } }),
          { status: 401 },
        ),
    ),
  )
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    headers: { 'x-api-key': 'sk-bad' },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
  })
  const res = await POST(req)
  expect(res.status).toBe(401)
  const text = await readAll(res)
  expect(text).toContain('Authentication Fails')
  expect(text).toContain('Settings')
})

test('with an API key, system prompt + display name are prepended upstream', async () => {
  const fetchMock = vi.fn(
    async (_url: string, _init: RequestInit) => new Response(sseStream(['ok'])),
  )
  vi.stubGlobal('fetch', fetchMock)
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    headers: { 'x-api-key': 'sk-test' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'hi' }],
      systemPrompt: 'Be terse.',
      displayName: 'Dan',
    }),
  })
  await readAll(await POST(req))

  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe('https://api.deepseek.com/chat/completions')
  expect(init.headers).toMatchObject({
    Authorization: 'Bearer sk-test',
  })
  const sent = JSON.parse(init.body as string)
  expect(sent.stream).toBe(true)
  expect(sent.messages[0]).toEqual({
    role: 'system',
    content: 'Be terse.\nThe user\'s name is Dan.',
  })
  expect(sent.messages[1]).toEqual({ role: 'user', content: 'hi' })
})
