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

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export function buildMessages(state: ConvState, nodeId: string): ChatMessage[] {
  // Walk from node up to root, collecting ancestors.
  const chain: ConvNode[] = []
  let cur: ConvNode | undefined = state.nodes[nodeId]
  while (cur) {
    chain.push(cur)
    cur = cur.parentId ? state.nodes[cur.parentId] : undefined
  }
  chain.reverse() // root -> node

  const messages: ChatMessage[] = []
  for (let i = 0; i < chain.length; i++) {
    const n = chain[i]
    messages.push({ role: 'user', content: n.question })
    const isTarget = i === chain.length - 1
    // Include the assistant answer for every ancestor, but not for the
    // target node (its answer is what we're about to request).
    if (!isTarget) messages.push({ role: 'assistant', content: n.answer })
  }
  return messages
}

export function setAnswer(
  state: ConvState,
  id: string,
  answer: string,
  status: NodeStatus,
): { state: ConvState } {
  const node = state.nodes[id]
  if (!node) throw new Error(`unknown node ${id}`)
  const next: ConvState = {
    ...state,
    nodes: { ...state.nodes, [id]: { ...node, answer, status } },
  }
  return { state: next }
}

export interface Chain {
  questions: string[] // root -> node, inclusive
  depth: number // root = 0
}

// The ancestor breadcrumb for a node: every question from the root down to and
// including this node, plus its depth. Drives the column header breadcrumb so a
// follow-up to the root (depth 1) reads differently from a follow-up of a
// follow-up (depth 2).
export function getChain(
  nodes: Record<string, ConvNode>,
  nodeId: string,
): Chain {
  const chain: ConvNode[] = []
  let cur: ConvNode | undefined = nodes[nodeId]
  while (cur) {
    chain.push(cur)
    cur = cur.parentId ? nodes[cur.parentId] : undefined
  }
  chain.reverse()
  return { questions: chain.map((n) => n.question), depth: chain.length - 1 }
}
