'use client'

import { Column } from './Column'
import type { ConvNode } from '@/lib/conversation'

export function ColumnCanvas({
  nodes,
  order,
  latestId = null,
  onFollowUp,
}: {
  nodes: Record<string, ConvNode>
  order: string[]
  latestId?: string | null
  onFollowUp: (parentId: string, question: string) => void
}) {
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
        <Column
          key={id}
          node={nodes[id]}
          isLatest={id === latestId}
          onFollowUp={onFollowUp}
        />
      ))}
      <div className="canvas__end" aria-hidden />
    </div>
  )
}
