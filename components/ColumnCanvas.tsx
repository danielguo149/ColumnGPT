'use client'

import { useEffect, useRef } from 'react'
import { Column } from './Column'
import type { ConvNode } from '@/lib/conversation'

export function ColumnCanvas({
  nodes,
  order,
  onFollowUp,
}: {
  nodes: Record<string, ConvNode>
  order: string[]
  onFollowUp: (parentId: string, question: string) => void
}) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', inline: 'end' })
  }, [order.length])

  if (order.length === 0) {
    return (
      <div className="canvas canvas--empty">
        <div className="canvas__empty-card">
          <span className="canvas__empty-dot" aria-hidden />
          <p>Ask a question to begin.</p>
          <span className="canvas__empty-hint">
            Each thread becomes a column. Follow-ups branch alongside.
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="canvas">
      {order.map((id) => (
        <Column key={id} node={nodes[id]} onFollowUp={onFollowUp} />
      ))}
      <div className="canvas__end" ref={endRef} aria-hidden />
    </div>
  )
}
