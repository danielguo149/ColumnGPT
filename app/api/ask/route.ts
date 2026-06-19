interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export const dynamic = 'force-dynamic'

// === API SEAM ===
// Today: returns a canned answer streamed word-by-word.
// Later: replace generateAnswer with a real Claude API call. The key stays
// server-side here; the response contract (a text stream) does not change.
function generateAnswer(messages: ChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')
  const q = lastUser?.content ?? 'your question'
  const depth = messages.filter((m) => m.role === 'user').length
  const lead =
    depth > 1
      ? `Building on the thread, here's more about "${q}".`
      : `Here's a thought on "${q}".`
  return (
    `${lead} This is a placeholder answer from the stubbed API seam, ` +
    `streamed token by token so the interface behaves exactly as it will ` +
    `once a real model is connected. Replace generateAnswer in ` +
    `app/api/ask/route.ts to go live.`
  )
}

export async function POST(req: Request): Promise<Response> {
  const { messages } = (await req.json()) as { messages: ChatMessage[] }
  const answer = generateAnswer(messages ?? [])
  const words = answer.split(' ')

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder()
      for (let i = 0; i < words.length; i++) {
        const chunk = i === 0 ? words[i] : ' ' + words[i]
        controller.enqueue(encoder.encode(chunk))
        await new Promise((r) => setTimeout(r, 18))
      }
      controller.close()
    },
  })

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
