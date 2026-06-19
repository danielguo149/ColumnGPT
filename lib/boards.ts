import { createState, type ConvState } from './conversation'

export interface Board {
  id: string
  name: string
  conversation: ConvState
}

export interface BoardsState {
  boards: Board[]
  activeId: string
}

const STORAGE_KEY = 'column-llm-boards'
const SEED_ID = 'board-1'

export function makeBoard(id: string, name: string): Board {
  return { id, name, conversation: createState() }
}

export function initialBoards(): BoardsState {
  return { boards: [makeBoard(SEED_ID, 'Board 1')], activeId: SEED_ID }
}

export function activeBoard(state: BoardsState): Board {
  return state.boards.find((b) => b.id === state.activeId) ?? state.boards[0]
}

export function addBoard(
  state: BoardsState,
  id: string,
  name: string,
): BoardsState {
  return {
    boards: [...state.boards, makeBoard(id, name)],
    activeId: id, // newly created board becomes active
  }
}

export function renameBoard(
  state: BoardsState,
  id: string,
  name: string,
): BoardsState {
  return {
    ...state,
    boards: state.boards.map((b) => (b.id === id ? { ...b, name } : b)),
  }
}

// Remove a board. There is always at least one board: deleting the last one
// replaces it with a fresh empty board. If the active board is removed, the
// first remaining board becomes active.
export function deleteBoard(state: BoardsState, id: string): BoardsState {
  const remaining = state.boards.filter((b) => b.id !== id)
  if (remaining.length === 0) {
    return initialBoards()
  }
  const activeId =
    state.activeId === id ? remaining[0].id : state.activeId
  return { boards: remaining, activeId }
}

export function setActive(state: BoardsState, id: string): BoardsState {
  return { ...state, activeId: id }
}

export function setConversation(
  state: BoardsState,
  id: string,
  conversation: ConvState,
): BoardsState {
  return {
    ...state,
    boards: state.boards.map((b) =>
      b.id === id ? { ...b, conversation } : b,
    ),
  }
}

// Any node left mid-stream when the page was closed shouldn't show a perpetual
// streaming cursor after reload.
function normalize(state: BoardsState): BoardsState {
  return {
    ...state,
    boards: state.boards.map((b) => ({
      ...b,
      conversation: {
        ...b.conversation,
        nodes: Object.fromEntries(
          Object.entries(b.conversation.nodes).map(([k, n]) => [
            k,
            n.status === 'streaming'
              ? { ...n, status: n.answer ? ('done' as const) : ('error' as const) }
              : n,
          ]),
        ),
      },
    })),
  }
}

export function loadBoards(): BoardsState {
  if (typeof localStorage === 'undefined') return initialBoards()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialBoards()
    const parsed = JSON.parse(raw) as BoardsState
    if (!parsed.boards?.length) return initialBoards()
    return normalize(parsed)
  } catch {
    return initialBoards()
  }
}

export function saveBoards(state: BoardsState): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

// Empty ConvState helper re-exported for tests/consumers that build boards.
export { createState }
