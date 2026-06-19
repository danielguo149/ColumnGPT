'use client'

import { Column } from './Column'
import { getChain, type ConvNode } from '@/lib/conversation'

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
        <div className="canvas__empty">
          <b>Ask a question to begin.</b>
          Each thread becomes a column. Follow-ups branch alongside.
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
          chain={getChain(nodes, id)}
          isLatest={id === latestId}
          onFollowUp={onFollowUp}
        />
      ))}
      <div className="canvas__end" aria-hidden />
    </div>
  )
}
