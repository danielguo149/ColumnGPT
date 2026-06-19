'use client'

import { ColumnCanvas } from '@/components/ColumnCanvas'
import { GlobalBar } from '@/components/GlobalBar'
import { useConversation } from '@/hooks/useConversation'

export default function Home() {
  const { nodes, order, latestId, ask, askFollowUp } = useConversation()
  return (
    <main>
      <ColumnCanvas
        nodes={nodes}
        order={order}
        latestId={latestId}
        onFollowUp={askFollowUp}
      />
      <GlobalBar onAsk={ask} />
    </main>
  )
}
