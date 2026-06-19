'use client'

import { ColumnCanvas } from '@/components/ColumnCanvas'
import { GlobalBar } from '@/components/GlobalBar'
import { Toolbar } from '@/components/Toolbar'
import { useConversation } from '@/hooks/useConversation'
import { useSettings } from '@/hooks/useSettings'

export default function Home() {
  const { nodes, order, latestId, ask, askFollowUp } = useConversation()
  const { settings } = useSettings()
  const rootCount = order.filter((id) => !nodes[id].parentId).length

  return (
    <main style={{ ['--accent' as string]: settings.accentColor }}>
      <Toolbar threadCount={rootCount} />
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
