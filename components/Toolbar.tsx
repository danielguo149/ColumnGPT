'use client'

import Link from 'next/link'

export function Toolbar({ threadCount }: { threadCount: number }) {
  return (
    <header className="toolbar">
      <span className="toolbar__logo" aria-hidden />
      <span className="toolbar__brand">Columns</span>
      <span className="toolbar__count">
        {threadCount} {threadCount === 1 ? 'thread' : 'threads'}
      </span>
      <span className="toolbar__spacer" />
      <Link className="toolbar__link" href="/settings">
        Settings
      </Link>
    </header>
  )
}
