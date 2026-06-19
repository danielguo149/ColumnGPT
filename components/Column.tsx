'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Chain, ConvNode } from '@/lib/conversation'

const STATUS_LABEL: Record<ConvNode['status'], string> = {
  streaming: 'streaming',
  done: 'answered',
  error: 'error',
}

export function Column({
  node,
  chain,
  onFollowUp,
  isLatest = false,
}: {
  node: ConvNode
  chain: Chain
  onFollowUp: (parentId: string, question: string) => void
  isLatest?: boolean
}) {
  const [text, setText] = useState('')
  const sectionRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // The newest column scrolls itself into view and focuses its follow-up bar.
  useEffect(() => {
    if (!isLatest) return
    sectionRef.current?.scrollIntoView?.({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    })
    inputRef.current?.focus?.()
  }, [isLatest])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    onFollowUp(node.id, q)
    setText('')
  }

  // Breadcrumb: every ancestor question, current one emphasized.
  const ancestors = chain.questions.slice(0, -1)

  return (
    <section ref={sectionRef} className="column">
      <div className="column__crumb">
        {ancestors.map((q, i) => (
          <span key={i} style={{ display: 'contents' }}>
            <span className="seg">{q}</span>
            <span className="sep">›</span>
          </span>
        ))}
        <span className="cur">{node.question}</span>
        <span className="column__depth">L{chain.depth}</span>
      </div>

      <h2 className="column__title">{node.question}</h2>

      <div className="column__answer" data-status={node.status}>
        {node.answer}
        {node.status === 'streaming' && (
          <span className="column__cursor" aria-hidden />
        )}
      </div>

      <div className="column__status">
        <span className="column__status-dot" data-status={node.status} aria-hidden />
        {STATUS_LABEL[node.status]}
        {node.parentId && ancestors.length > 0
          ? ` · follow-up to “${ancestors[ancestors.length - 1]}”`
          : ''}
      </div>

      <form className="column__bar" onSubmit={submit}>
        <input
          ref={inputRef}
          className="column__input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask a follow-up"
          aria-label="Ask a follow-up"
        />
      </form>
    </section>
  )
}
