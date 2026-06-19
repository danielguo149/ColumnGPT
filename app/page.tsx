'use client'

import { ColumnCanvas } from '@/components/ColumnCanvas'
import { GlobalBar } from '@/components/GlobalBar'
import { useConversation } from '@/hooks/useConversation'

export default function Home() {
  const { nodes, order, ask, askFollowUp } = useConversation()
  return (
    <main>
      <ColumnCanvas nodes={nodes} order={order} onFollowUp={askFollowUp} />
      <GlobalBar onAsk={ask} />
    </main>
  )
}
