import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { useBoards } from './useBoards'
import { loadBoards } from '@/lib/boards'
import { addRoot, createState } from '@/lib/conversation'

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

async function mounted() {
  const hook = renderHook(() => useBoards())
  await waitFor(() => expect(hook.result.current.loaded).toBe(true))
  return hook
}

test('starts with one active board', async () => {
  const { result } = await mounted()
  expect(result.current.boards).toHaveLength(1)
  expect(result.current.activeId).toBe(result.current.boards[0].id)
})

test('createBoard adds a board, activates it, and persists', async () => {
  const { result } = await mounted()
  act(() => result.current.createBoard())
  expect(result.current.boards).toHaveLength(2)
  expect(result.current.activeId).toBe(result.current.boards[1].id)
  expect(loadBoards().boards).toHaveLength(2)
})

test('switchBoard changes the active board', async () => {
  const { result } = await mounted()
  act(() => result.current.createBoard())
  const firstId = result.current.boards[0].id
  act(() => result.current.switchBoard(firstId))
  expect(result.current.activeId).toBe(firstId)
})

test('renameBoard updates the name and persists', async () => {
  const { result } = await mounted()
  const id = result.current.activeId
  act(() => result.current.renameBoard(id, 'Research'))
  expect(result.current.activeBoard.name).toBe('Research')
  expect(loadBoards().boards[0].name).toBe('Research')
})

test('deleteBoard removes a board', async () => {
  const { result } = await mounted()
  act(() => result.current.createBoard())
  const second = result.current.activeId
  act(() => result.current.deleteBoard(second))
  expect(result.current.boards.find((b) => b.id === second)).toBeUndefined()
})

test('updateActiveConversation persists into the active board only', async () => {
  const { result } = await mounted()
  act(() => result.current.createBoard()) // second board active
  const secondId = result.current.activeId
  const conv = addRoot(createState(), 'r1', 'Hi').state
  act(() => result.current.updateActiveConversation(conv))

  const stored = loadBoards()
  expect(stored.boards.find((b) => b.id === secondId)!.conversation.rootIds).toEqual(['r1'])
  expect(stored.boards[0].conversation.rootIds).toEqual([]) // first untouched
})
