'use client'

import { ColumnCanvas } from './ColumnCanvas'
import { GlobalBar } from './GlobalBar'
import { useConversation } from '@/hooks/useConversation'
import type { Board } from '@/lib/boards'
import type { ConvState } from '@/lib/conversation'

// Renders one board's canvas. Mounted with key={board.id} by the parent, so
// switching boards remounts it and re-seeds the conversation from that board.
export function Workspace({
  board,
  onConversationChange,
}: {
  board: Board
  onConversationChange: (state: ConvState) => void
}) {
  const { nodes, order, latestId, ask, askFollowUp } = useConversation(
    board.conversation,
    onConversationChange,
  )

  return (
    <>
      <ColumnCanvas
        nodes={nodes}
        order={order}
        latestId={latestId}
        onFollowUp={askFollowUp}
      />
      <GlobalBar onAsk={ask} />
    </>
  )
}
