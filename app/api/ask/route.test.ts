import { expect, test } from 'vitest'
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
