'use client'

import { useState, type FormEvent } from 'react'

export function GlobalBar({ onAsk }: { onAsk: (question: string) => void }) {
  const [text, setText] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    onAsk(q)
    setText('')
  }

  return (
    <form className="global-bar" onSubmit={submit}>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask anything to start a new thread…"
        aria-label="Ask anything"
      />
    </form>
  )
}
