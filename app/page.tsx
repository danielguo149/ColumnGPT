'use client'

import { Toolbar } from '@/components/Toolbar'
import { Workspace } from '@/components/Workspace'
import { useBoards } from '@/hooks/useBoards'
import { useSettings } from '@/hooks/useSettings'

export default function Home() {
  const { settings } = useSettings()
  const {
    boards,
    activeId,
    activeBoard,
    loaded,
    createBoard,
    renameBoard,
    deleteBoard,
    switchBoard,
    updateActiveConversation,
  } = useBoards()

  const rootCount = activeBoard.conversation.rootIds.length

  return (
    <main style={{ ['--accent' as string]: settings.accentColor }}>
      <Toolbar
        activeBoardName={activeBoard.name}
        threadCount={rootCount}
        boards={boards}
        activeId={activeId}
        onSwitch={switchBoard}
        onCreate={createBoard}
        onRename={renameBoard}
        onDelete={deleteBoard}
      />
      {/* Gate on loaded so the workspace mounts once with the stored board,
          then remounts on board switch (key={activeId}). */}
      {loaded && (
        <Workspace
          key={activeId}
          board={activeBoard}
          onConversationChange={updateActiveConversation}
        />
      )}
    </main>
  )
}
