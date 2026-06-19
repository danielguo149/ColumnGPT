import { afterEach, beforeEach, expect, test } from 'vitest'
import {
  activeBoard,
  addBoard,
  deleteBoard,
  initialBoards,
  loadBoards,
  renameBoard,
  saveBoards,
  setActive,
  setConversation,
} from './boards'
import { addRoot, createState, setAnswer } from './conversation'

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

test('initialBoards has one board that is active', () => {
  const s = initialBoards()
  expect(s.boards).toHaveLength(1)
  expect(s.activeId).toBe(s.boards[0].id)
})

test('addBoard appends and makes the new board active', () => {
  let s = initialBoards()
  s = addBoard(s, 'b2', 'Trip')
  expect(s.boards.map((b) => b.id)).toEqual(['board-1', 'b2'])
  expect(s.activeId).toBe('b2')
  expect(activeBoard(s).name).toBe('Trip')
})

test('renameBoard changes the name', () => {
  let s = addBoard(initialBoards(), 'b2', 'Trip')
  s = renameBoard(s, 'b2', 'Vacation')
  expect(activeBoard(s).name).toBe('Vacation')
})

test('deleteBoard removes it and re-points active to the first remaining', () => {
  let s = addBoard(initialBoards(), 'b2', 'Trip') // active = b2
  s = deleteBoard(s, 'b2')
  expect(s.boards.map((b) => b.id)).toEqual(['board-1'])
  expect(s.activeId).toBe('board-1')
})

test('deleting the last board yields a fresh empty board', () => {
  let s = initialBoards()
  s = deleteBoard(s, s.boards[0].id)
  expect(s.boards).toHaveLength(1)
  expect(activeBoard(s).conversation.rootIds).toEqual([])
})

test('setConversation replaces a board conversation; boards are isolated', () => {
  let s = addBoard(initialBoards(), 'b2', 'Trip')
  const conv = addRoot(createState(), 'r1', 'Q in b2').state
  s = setConversation(s, 'b2', conv)
  expect(s.boards.find((b) => b.id === 'b2')!.conversation.rootIds).toEqual([
    'r1',
  ])
  // board-1 untouched
  expect(s.boards.find((b) => b.id === 'board-1')!.conversation.rootIds).toEqual(
    [],
  )
})

test('save/load round-trips boards through localStorage', () => {
  let s = addBoard(initialBoards(), 'b2', 'Trip')
  s = setActive(s, 'b2')
  s = setConversation(s, 'b2', addRoot(createState(), 'r1', 'Hello').state)
  saveBoards(s)
  const loaded = loadBoards()
  expect(loaded.activeId).toBe('b2')
  expect(loaded.boards.find((b) => b.id === 'b2')!.conversation.nodes['r1'].question).toBe(
    'Hello',
  )
})

test('loadBoards returns a default board when nothing is stored', () => {
  expect(loadBoards().boards).toHaveLength(1)
})

test('loadBoards normalizes dangling streaming nodes', () => {
  let conv = addRoot(createState(), 'r1', 'Q').state
  conv = setAnswer(conv, 'r1', 'partial answer', 'streaming').state
  const s = setConversation(initialBoards(), 'board-1', conv)
  saveBoards(s)
  const loaded = loadBoards()
  expect(loaded.boards[0].conversation.nodes['r1'].status).toBe('done')
})
