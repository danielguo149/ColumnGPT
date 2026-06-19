interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface AskBody {
  messages: ChatMessage[]
  model?: string
  systemPrompt?: string
  displayName?: string
}

export const dynamic = 'force-dynamic'

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions'

// === STUB SEAM ===
// Used when no API key is provided, so the UI works out of the box. Streamed
// word-by-word to exercise the same path as the real model.
function generateAnswer(messages: ChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')
  const q = lastUser?.content ?? 'your question'
  const depth = messages.filter((m) => m.role === 'user').length
  const lead =
    depth > 1
      ? `Building on the thread, here's more about “${q}”.`
      : `Here's a thought on “${q}”.`
  return (
    `${lead} This is a placeholder answer — add a DeepSeek API key in Settings ` +
    `to get real, streamed responses.`
  )
}

function stubStream(messages: ChatMessage[]): ReadableStream<Uint8Array> {
  const words = generateAnswer(messages).split(' ')
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder()
      for (let i = 0; i < words.length; i++) {
        controller.enqueue(encoder.encode(i === 0 ? words[i] : ' ' + words[i]))
        await new Promise((r) => setTimeout(r, 18))
      }
      controller.close()
    },
  })
}

// Build the message array sent upstream: an optional system message (system
// prompt + the user's display name) followed by the conversation chain.
function withSystem(body: AskBody): ChatMessage[] {
  const parts: string[] = []
  if (body.systemPrompt?.trim()) parts.push(body.systemPrompt.trim())
  if (body.displayName?.trim())
    parts.push(`The user's name is ${body.displayName.trim()}.`)
  const system = parts.join('\n')
  return system
    ? [{ role: 'system', content: system }, ...body.messages]
    : body.messages
}

// Transform DeepSeek's OpenAI-style SSE (`data: {json}` lines whose
// choices[0].delta.content carries text, ending with `data: [DONE]`) into the
// plain-text stream the client consumes.
function transformDeepSeek(
  upstream: ReadableStream<Uint8Array>,
): ReadableStream<Uint8Array> {
  const reader = upstream.getReader()
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? '' // keep the last partial line
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data:')) continue
          const payload = trimmed.slice(5).trim()
          if (payload === '[DONE]') continue
          try {
            const json = JSON.parse(payload)
            const text = json?.choices?.[0]?.delta?.content
            if (text) controller.enqueue(encoder.encode(text))
          } catch {
            // ignore keep-alives / non-JSON lines
          }
        }
      }
      controller.close()
    },
  })
}

export async function POST(req: Request): Promise<Response> {
  const body = (await req.json()) as AskBody
  const apiKey = req.headers.get('x-api-key')?.trim()

  // No key → stubbed answer so the prototype works without configuration.
  if (!apiKey) {
    return new Response(stubStream(body.messages ?? []), {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  const upstream = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: body.model ?? 'deepseek-chat',
      messages: withSystem(body),
      stream: true,
    }),
  })

  if (!upstream.ok || !upstream.body) {
    const raw = await upstream.text().catch(() => '')
    let message = raw.slice(0, 200)
    try {
      const j = JSON.parse(raw)
      if (j?.error?.message) message = j.error.message
    } catch {
      // keep raw slice
    }
    const hint =
      upstream.status === 401
        ? ' Check your API key in Settings.'
        : ''
    // Propagate the upstream status so the client renders an error state.
    return new Response(`DeepSeek error (${upstream.status}): ${message}${hint}`, {
      status: upstream.status,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }

  return new Response(transformDeepSeek(upstream.body), {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
