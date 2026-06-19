'use client'

import { useState, type KeyboardEvent } from 'react'
import type { Board } from '@/lib/boards'

export function BoardMenu({
  boards,
  activeId,
  onSwitch,
  onCreate,
  onRename,
  onDelete,
  onClose,
}: {
  boards: Board[]
  activeId: string
  onSwitch: (id: string) => void
  onCreate: () => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const startRename = (b: Board) => {
    setEditingId(b.id)
    setDraft(b.name)
  }

  const commitRename = () => {
    if (editingId) {
      const name = draft.trim()
      if (name) onRename(editingId, name)
    }
    setEditingId(null)
  }

  const onRenameKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') commitRename()
    if (e.key === 'Escape') setEditingId(null)
  }

  return (
    <>
      <div className="menu-backdrop" onClick={onClose} aria-hidden />
      <div className="board-menu" role="menu" aria-label="Boards">
        <div className="board-menu__head">Thought boards</div>

        {boards.map((b) => (
          <div
            key={b.id}
            className={
              'board-menu__item' +
              (b.id === activeId ? ' board-menu__item--active' : '')
            }
          >
            <span className="board-menu__dot" aria-hidden />
            {editingId === b.id ? (
              <input
                className="board-menu__rename"
                value={draft}
                autoFocus
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commitRename}
                onKeyDown={onRenameKey}
                aria-label="Rename board"
              />
            ) : (
              <button
                className="board-menu__name"
                onClick={() => {
                  onSwitch(b.id)
                  onClose()
                }}
              >
                {b.name}
              </button>
            )}
            <span className="board-menu__row-actions">
              <button
                className="icon-btn"
                onClick={() => startRename(b)}
                aria-label={`Rename ${b.name}`}
              >
                edit
              </button>
              <button
                className="icon-btn"
                onClick={() => onDelete(b.id)}
                aria-label={`Delete ${b.name}`}
              >
                ✕
              </button>
            </span>
          </div>
        ))}

        <button
          className="board-menu__new"
          onClick={() => {
            onCreate()
            onClose()
          }}
        >
          + New board
        </button>
      </div>
    </>
  )
}
