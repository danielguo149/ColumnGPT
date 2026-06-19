'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  activeBoard as selectActive,
  addBoard,
  deleteBoard as removeBoard,
  initialBoards,
  loadBoards,
  renameBoard as rename,
  saveBoards,
  setActive,
  setConversation,
  type BoardsState,
} from '@/lib/boards'
import type { ConvState } from '@/lib/conversation'

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `board-${Math.floor(performance.now())}`
}

export function useBoards() {
  const [state, setState] = useState<BoardsState>(() => initialBoards())
  const [loaded, setLoaded] = useState(false)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    const loadedState = loadBoards()
    stateRef.current = loadedState
    setState(loadedState)
    setLoaded(true)
  }, [])

  // All mutations funnel through commit: update ref synchronously, render, persist.
  const commit = useCallback((next: BoardsState) => {
    stateRef.current = next
    setState(next)
    saveBoards(next)
  }, [])

  const createBoard = useCallback(() => {
    const n = stateRef.current.boards.length + 1
    commit(addBoard(stateRef.current, newId(), `Board ${n}`))
  }, [commit])

  const renameBoard = useCallback(
    (id: string, name: string) => commit(rename(stateRef.current, id, name)),
    [commit],
  )

  const deleteBoard = useCallback(
    (id: string) => commit(removeBoard(stateRef.current, id)),
    [commit],
  )

  const switchBoard = useCallback(
    (id: string) => commit(setActive(stateRef.current, id)),
    [commit],
  )

  // Persist the active board's conversation as it changes (used by the workspace).
  const updateActiveConversation = useCallback(
    (conversation: ConvState) =>
      commit(
        setConversation(stateRef.current, stateRef.current.activeId, conversation),
      ),
    [commit],
  )

  return {
    boards: state.boards,
    activeId: state.activeId,
    activeBoard: selectActive(state),
    loaded,
    createBoard,
    renameBoard,
    deleteBoard,
    switchBoard,
    updateActiveConversation,
  }
}
