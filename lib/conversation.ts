export type NodeStatus = 'streaming' | 'done' | 'error'

export interface ConvNode {
  id: string
  parentId: string | null
  rootId: string
  accentIndex: number
  question: string
  answer: string
  status: NodeStatus
}

export interface ConvState {
  nodes: Record<string, ConvNode>
  rootIds: string[]
  childIds: Record<string, string[]> // parentId -> ordered child ids
}

export function createState(): ConvState {
  return { nodes: {}, rootIds: [], childIds: {} }
}

export function addRoot(
  state: ConvState,
  id: string,
  question: string,
): { state: ConvState; node: ConvNode } {
  const node: ConvNode = {
    id,
    parentId: null,
    rootId: id,
    accentIndex: state.rootIds.length,
    question,
    answer: '',
    status: 'streaming',
  }
  const next: ConvState = {
    nodes: { ...state.nodes, [id]: node },
    rootIds: [...state.rootIds, id],
    childIds: { ...state.childIds, [id]: [] },
  }
  return { state: next, node }
}

export function addChild(
  state: ConvState,
  id: string,
  parentId: string,
  question: string,
): { state: ConvState; node: ConvNode } {
  const parent = state.nodes[parentId]
  if (!parent) throw new Error(`unknown parent ${parentId}`)
  const node: ConvNode = {
    id,
    parentId,
    rootId: parent.rootId,
    accentIndex: parent.accentIndex,
    question,
    answer: '',
    status: 'streaming',
  }
  const next: ConvState = {
    nodes: { ...state.nodes, [id]: node },
    rootIds: state.rootIds,
    childIds: {
      ...state.childIds,
      [parentId]: [...(state.childIds[parentId] ?? []), id],
      [id]: [],
    },
  }
  return { state: next, node }
}

export function flattenOrder(state: ConvState): string[] {
  const out: string[] = []
  const visit = (id: string) => {
    out.push(id)
    for (const child of state.childIds[id] ?? []) visit(child)
  }
  for (const root of state.rootIds) visit(root)
  return out
}
