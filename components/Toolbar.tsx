'use client'

import Link from 'next/link'
import { useState } from 'react'
import { BoardMenu } from './BoardMenu'
import type { Board } from '@/lib/boards'

export function Toolbar({
  activeBoardName,
  threadCount,
  boards,
  activeId,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
}: {
  activeBoardName: string
  threadCount: number
  boards: Board[]
  activeId: string
  onSwitch: (id: string) => void
  onCreate: () => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <header className="toolbar">
      <span className="toolbar__logo" aria-hidden />
      <button
        className="menu-btn"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="menu-btn__bars" aria-hidden>
          <span />
          <span />
          <span />
        </span>
        {activeBoardName}
        <span className="menu-btn__caret" aria-hidden>
          ▾
        </span>
      </button>
      <span className="toolbar__count">
        {threadCount} {threadCount === 1 ? 'thread' : 'threads'}
      </span>

      <span className="toolbar__spacer" />
      <Link className="toolbar__link" href="/settings">
        Settings
      </Link>

      {open && (
        <BoardMenu
          boards={boards}
          activeId={activeId}
          onSwitch={onSwitch}
          onCreate={onCreate}
          onRename={onRename}
          onDelete={onDelete}
          onClose={() => setOpen(false)}
        />
      )}
    </header>
  )
}
