'use client'

import { useState, type FormEvent } from 'react'
import { accentForIndex } from '@/lib/accents'
import type { ConvNode } from '@/lib/conversation'

export function Column({
  node,
  onFollowUp,
}: {
  node: ConvNode
  onFollowUp: (parentId: string, question: string) => void
}) {
  const [text, setText] = useState('')
  const accent = accentForIndex(node.accentIndex)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    onFollowUp(node.id, q)
    setText('')
  }

  return (
    <section className="column" style={{ ['--accent' as string]: accent }}>
      <div className="column__lineage">
        <span className="column__lineage-dot" aria-hidden />
        {node.parentId ? 'follow-up' : 'thread'}
      </div>
      <h2 className="column__title">{node.question}</h2>
      <div className="column__answer" data-status={node.status}>
        {node.answer}
        {node.status === 'streaming' && (
          <span className="column__cursor" aria-hidden />
        )}
      </div>
      <form className="column__bar" onSubmit={submit}>
        <input
          className="column__input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask a follow-up…"
          aria-label="Ask a follow-up"
        />
      </form>
    </section>
  )
}
