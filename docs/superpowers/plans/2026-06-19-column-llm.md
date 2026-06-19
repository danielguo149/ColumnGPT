# Column LLM Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **UI tasks (5–8) MUST engage the `frontend-design:frontend-design` skill during execution** to elevate the baseline styling in this plan into a polished "Quiet Canvas" interface. The CSS in those tasks is a correct, functional starting point — not the ceiling.

**Goal:** Build a Next.js prototype where each question spawns a column in a horizontally-scrolling branching tree, with a server-side API seam stubbed for a real LLM.

**Architecture:** Client-side React holds a conversation tree (flat node map). Pure tree logic lives in `lib/conversation.ts`. A Next.js route handler `/api/ask` returns a simulated token stream today and a real Claude call later. Columns render in pre-order (tree-grouped) inside a horizontal scroll canvas.

**Tech Stack:** Next.js (App Router, TypeScript), React, Vitest + React Testing Library + jsdom. No Tailwind; plain CSS in `app/globals.css`.

---

## File Structure

- `lib/conversation.ts` — pure conversation-tree logic (nodes, ordering, message-building). No React.
- `lib/conversation.test.ts` — unit tests for the above.
- `lib/accents.ts` — the muted accent palette + helper.
- `app/api/ask/route.ts` — POST handler returning a streamed answer (stubbed).
- `app/api/ask/route.test.ts` — test the route returns a streamed body.
- `hooks/useConversation.ts` — React hook wrapping `conversation.ts` state + the streaming fetch.
- `components/Column.tsx` — one Q→A node: title, answer, follow-up bar.
- `components/ColumnCanvas.tsx` — horizontal scroll container; renders ordered columns; scroll-into-view.
- `components/GlobalBar.tsx` — fixed-bottom new-root input.
- `app/page.tsx` — composes the hook + canvas + global bar.
- `app/globals.css` — Quiet Canvas theme.

---

## Task 0: Scaffold Next.js + test harness

**Files:**
- Create: project files via `create-next-app`
- Create: `vitest.config.ts`, `vitest.setup.ts`

- [ ] **Step 1: Scaffold Next.js into a temp dir and merge into the project**

The project root already contains `.git`, `.gitignore`, and `docs/`, so scaffold elsewhere and copy in.

```bash
cd /Users/danielguo
npx create-next-app@latest /tmp/column-llm-scaffold \
  --ts --app --no-tailwind --no-eslint --no-src-dir \
  --import-alias "@/*" --use-npm --turbopack
# Copy everything except the scaffold's git/gitignore into our project:
rsync -a --exclude='.git' --exclude='.gitignore' /tmp/column-llm-scaffold/ /Users/danielguo/column-llm/
rm -rf /tmp/column-llm-scaffold
cd /Users/danielguo/column-llm
npm install
```

- [ ] **Step 2: Install test dependencies**

```bash
cd /Users/danielguo/column-llm
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event
```

- [ ] **Step 3: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
})
```

- [ ] **Step 4: Create `vitest.setup.ts`**

```ts
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 5: Add the test script to `package.json`**

In the `"scripts"` block add:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 6: Add a smoke test to verify the harness**

Create `lib/smoke.test.ts`:

```ts
import { expect, test } from 'vitest'
test('harness works', () => {
  expect(1 + 1).toBe(2)
})
```

- [ ] **Step 7: Run it**

Run: `npm test`
Expected: PASS (1 test). Then delete `lib/smoke.test.ts`.

```bash
rm lib/smoke.test.ts
```

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js app with Vitest harness"
```

---

## Task 1: Accent palette

**Files:**
- Create: `lib/accents.ts`
- Test: `lib/accents.test.ts`

- [ ] **Step 1: Write the failing test**

`lib/accents.test.ts`:

```ts
import { expect, test } from 'vitest'
import { ACCENTS, accentForIndex } from './accents'

test('palette has 5 muted accents', () => {
  expect(ACCENTS).toHaveLength(5)
})

test('accentForIndex wraps around the palette', () => {
  expect(accentForIndex(0)).toBe(ACCENTS[0])
  expect(accentForIndex(5)).toBe(ACCENTS[0])
  expect(accentForIndex(6)).toBe(ACCENTS[1])
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/accents.test.ts`
Expected: FAIL — cannot find module './accents'.

- [ ] **Step 3: Implement**

`lib/accents.ts`:

```ts
// Muted, desaturated tones that sit calmly on the warm-gray Quiet Canvas field.
export const ACCENTS = [
  '#5b7a9d', // slate blue
  '#7a8a6d', // sage
  '#a5816b', // clay
  '#8d7a99', // mauve
  '#6d9a94', // teal
] as const

export function accentForIndex(i: number): string {
  return ACCENTS[i % ACCENTS.length]
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/accents.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/accents.ts lib/accents.test.ts
git commit -m "feat: add muted accent palette for branch families"
```

---

## Task 2: Conversation tree — creation & ordering

**Files:**
- Create: `lib/conversation.ts`
- Test: `lib/conversation.test.ts`

- [ ] **Step 1: Write the failing test**

`lib/conversation.test.ts`:

```ts
import { expect, test } from 'vitest'
import {
  createState,
  addRoot,
  addChild,
  flattenOrder,
} from './conversation'

test('addRoot adds a root with a new family accent index', () => {
  let s = createState()
  const r1 = addRoot(s, 'r1', 'Why is the sky blue?')
  s = r1.state
  expect(s.nodes['r1'].parentId).toBeNull()
  expect(s.nodes['r1'].rootId).toBe('r1')
  expect(s.nodes['r1'].accentIndex).toBe(0)

  const r2 = addRoot(s, 'r2', 'How do plants grow?')
  s = r2.state
  expect(s.nodes['r2'].accentIndex).toBe(1)
})

test('addChild inherits rootId and accent from parent', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Root Q').state
  s = addChild(s, 'c1', 'r1', 'Follow-up').state
  expect(s.nodes['c1'].parentId).toBe('r1')
  expect(s.nodes['c1'].rootId).toBe('r1')
  expect(s.nodes['c1'].accentIndex).toBe(0)
})

test('flattenOrder is pre-order: child sits right after its parent subtree', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Root1').state      // r1
  s = addChild(s, 'c1', 'r1', 'c1').state   // r1 > c1
  s = addChild(s, 'c2', 'c1', 'c2').state   // r1 > c1 > c2
  s = addRoot(s, 'r2', 'Root2').state       // r2 (new family)
  s = addChild(s, 'c3', 'r1', 'c3').state   // r1 > c3 (second child of r1)
  expect(flattenOrder(s)).toEqual(['r1', 'c1', 'c2', 'c3', 'r2'])
})

test('new nodes start in streaming status with empty answer', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Q').state
  expect(s.nodes['r1'].status).toBe('streaming')
  expect(s.nodes['r1'].answer).toBe('')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/conversation.test.ts`
Expected: FAIL — cannot find module './conversation'.

- [ ] **Step 3: Implement**

`lib/conversation.ts`:

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/conversation.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add lib/conversation.ts lib/conversation.test.ts
git commit -m "feat: conversation tree creation and pre-order layout"
```

---

## Task 3: Conversation tree — context chain & answer updates

**Files:**
- Modify: `lib/conversation.ts`
- Test: `lib/conversation.test.ts` (append)

- [ ] **Step 1: Write the failing test (append to `lib/conversation.test.ts`)**

```ts
import { buildMessages, setAnswer } from './conversation'

test('buildMessages returns root->node chain ending in the node question', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Why blue?').state
  s = setAnswer(s, 'r1', 'Rayleigh scattering.', 'done').state
  s = addChild(s, 'c1', 'r1', 'What about sunsets?').state
  s = setAnswer(s, 'c1', 'Longer path scatters blue out.', 'done').state
  s = addChild(s, 'c2', 'c1', 'Why not green?').state

  expect(buildMessages(s, 'c2')).toEqual([
    { role: 'user', content: 'Why blue?' },
    { role: 'assistant', content: 'Rayleigh scattering.' },
    { role: 'user', content: 'What about sunsets?' },
    { role: 'assistant', content: 'Longer path scatters blue out.' },
    { role: 'user', content: 'Why not green?' },
  ])
})

test('buildMessages excludes sibling branches', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Root').state
  s = setAnswer(s, 'r1', 'Root answer.', 'done').state
  s = addChild(s, 'a', 'r1', 'Branch A').state
  s = setAnswer(s, 'a', 'A answer.', 'done').state
  s = addChild(s, 'b', 'r1', 'Branch B').state
  // Branch B must not see Branch A:
  expect(buildMessages(s, 'b')).toEqual([
    { role: 'user', content: 'Root' },
    { role: 'assistant', content: 'Root answer.' },
    { role: 'user', content: 'Branch B' },
  ])
})

test('setAnswer updates answer text and status immutably', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Q').state
  const before = s.nodes['r1']
  s = setAnswer(s, 'r1', 'partial', 'streaming').state
  expect(s.nodes['r1'].answer).toBe('partial')
  expect(s.nodes['r1'].status).toBe('streaming')
  expect(before.answer).toBe('') // original not mutated
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/conversation.test.ts`
Expected: FAIL — `buildMessages`/`setAnswer` not exported.

- [ ] **Step 3: Implement (append to `lib/conversation.ts`)**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run lib/conversation.test.ts`
Expected: PASS (7 tests total).

- [ ] **Step 5: Commit**

```bash
git add lib/conversation.ts lib/conversation.test.ts
git commit -m "feat: context-chain message building and answer updates"
```

---

## Task 4: API route — stubbed streaming answer

**Files:**
- Create: `app/api/ask/route.ts`
- Test: `app/api/ask/route.test.ts`

- [ ] **Step 1: Write the failing test**

`app/api/ask/route.test.ts`:

```ts
import { expect, test } from 'vitest'
import { POST } from './route'

async function readAll(res: Response): Promise<string> {
  const reader = res.body!.getReader()
  const decoder = new TextDecoder()
  let out = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    out += decoder.decode(value)
  }
  return out
}

test('POST returns a streamed non-empty text body', async () => {
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Why is the sky blue?' }],
    }),
  })
  const res = await POST(req)
  expect(res.status).toBe(200)
  const text = await readAll(res)
  expect(text.length).toBeGreaterThan(0)
})

test('POST echoes the last user question into the stubbed answer', async () => {
  const req = new Request('http://localhost/api/ask', {
    method: 'POST',
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'quantum entanglement' }],
    }),
  })
  const res = await POST(req)
  const text = await readAll(res)
  expect(text).toContain('quantum entanglement')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run app/api/ask/route.test.ts`
Expected: FAIL — cannot find module './route'.

- [ ] **Step 3: Implement**

`app/api/ask/route.ts`:

```ts
interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export const dynamic = 'force-dynamic'

// === API SEAM ===
// Today: returns a canned answer streamed word-by-word.
// Later: replace generateAnswer with a real Claude API call. The key stays
// server-side here; the response contract (a text stream) does not change.
function generateAnswer(messages: ChatMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user')
  const q = lastUser?.content ?? 'your question'
  const depth = messages.filter((m) => m.role === 'user').length
  const lead =
    depth > 1
      ? `Building on the thread, here's more about “${q}”.`
      : `Here's a thought on “${q}”.`
  return (
    `${lead} This is a placeholder answer from the stubbed API seam, ` +
    `streamed token by token so the interface behaves exactly as it will ` +
    `once a real model is connected. Replace generateAnswer in ` +
    `app/api/ask/route.ts to go live.`
  )
}

export async function POST(req: Request): Promise<Response> {
  const { messages } = (await req.json()) as { messages: ChatMessage[] }
  const answer = generateAnswer(messages ?? [])
  const words = answer.split(' ')

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder()
      for (let i = 0; i < words.length; i++) {
        const chunk = i === 0 ? words[i] : ' ' + words[i]
        controller.enqueue(encoder.encode(chunk))
        // Small delay to simulate generation latency.
        await new Promise((r) => setTimeout(r, 18))
      }
      controller.close()
    },
  })

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run app/api/ask/route.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add app/api/ask/route.ts app/api/ask/route.test.ts
git commit -m "feat: stubbed streaming /api/ask route with LLM seam"
```

---

## Task 5: useConversation hook (state + streaming fetch)

**Files:**
- Create: `hooks/useConversation.ts`
- Test: `hooks/useConversation.test.ts`

- [ ] **Step 1: Write the failing test**

`hooks/useConversation.test.ts`:

```ts
import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useConversation } from './useConversation'

function mockStream(text: string) {
  const encoder = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(encoder.encode(text))
      c.close()
    },
  })
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(mockStream('STREAMED ANSWER'))),
  )
})
afterEach(() => vi.unstubAllGlobals())

test('ask() creates a root and fills its answer from the stream', async () => {
  const { result } = renderHook(() => useConversation())
  await act(async () => {
    await result.current.ask('Why blue?')
  })
  const order = result.current.order
  expect(order).toHaveLength(1)
  const node = result.current.nodes[order[0]]
  expect(node.question).toBe('Why blue?')
  await waitFor(() => {
    expect(result.current.nodes[order[0]].answer).toBe('STREAMED ANSWER')
    expect(result.current.nodes[order[0]].status).toBe('done')
  })
})

test('askFollowUp() creates a child of the given parent', async () => {
  const { result } = renderHook(() => useConversation())
  let parentId = ''
  await act(async () => {
    parentId = await result.current.ask('Root')
  })
  await act(async () => {
    await result.current.askFollowUp(parentId, 'Follow-up')
  })
  expect(result.current.order).toHaveLength(2)
  const childId = result.current.order[1]
  expect(result.current.nodes[childId].parentId).toBe(parentId)
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run hooks/useConversation.test.ts`
Expected: FAIL — cannot find module './useConversation'.

- [ ] **Step 3: Implement**

`hooks/useConversation.ts`:

```ts
'use client'

import { useCallback, useRef, useState } from 'react'
import {
  addChild,
  addRoot,
  buildMessages,
  createState,
  flattenOrder,
  setAnswer,
  type ConvState,
} from '@/lib/conversation'

let counter = 0
function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  counter += 1
  return `id-${counter}`
}

export function useConversation() {
  const [state, setState] = useState<ConvState>(() => createState())
  const stateRef = useRef(state)
  stateRef.current = state

  const streamInto = useCallback(async (id: string) => {
    const messages = buildMessages(stateRef.current, id)
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      })
      if (!res.ok || !res.body) throw new Error(`bad response ${res.status}`)
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let acc = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        acc += decoder.decode(value, { stream: true })
        setState((s) => setAnswer(s, id, acc, 'streaming').state)
      }
      setState((s) => setAnswer(s, id, acc, 'done').state)
    } catch {
      setState((s) =>
        setAnswer(s, id, 'Something went wrong. Try again.', 'error').state,
      )
    }
  }, [])

  const ask = useCallback(
    async (question: string): Promise<string> => {
      const id = newId()
      setState((s) => addRoot(s, id, question).state)
      await streamInto(id)
      return id
    },
    [streamInto],
  )

  const askFollowUp = useCallback(
    async (parentId: string, question: string): Promise<string> => {
      const id = newId()
      setState((s) => addChild(s, id, parentId, question).state)
      await streamInto(id)
      return id
    },
    [streamInto],
  )

  return {
    nodes: state.nodes,
    order: flattenOrder(state),
    ask,
    askFollowUp,
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run hooks/useConversation.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add hooks/useConversation.ts hooks/useConversation.test.ts
git commit -m "feat: useConversation hook with streaming consumption"
```

---

## Task 6: Quiet Canvas theme + Column component

> **Engage `frontend-design:frontend-design` for this task.** The CSS below is a correct baseline; use the skill to refine spacing, type scale, shadows, and motion into a polished result. Keep the palette (warm gray field, white cards, monochrome ink, muted family accents) and the structural classnames so tests keep passing.

**Files:**
- Modify: `app/globals.css`
- Create: `components/Column.tsx`
- Test: `components/Column.test.tsx`

- [ ] **Step 1: Write the failing test**

`components/Column.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Column } from './Column'
import type { ConvNode } from '@/lib/conversation'

const node: ConvNode = {
  id: 'r1',
  parentId: null,
  rootId: 'r1',
  accentIndex: 0,
  question: 'Why is the sky blue?',
  answer: 'Rayleigh scattering.',
  status: 'done',
}

test('renders the question as the bolded title and the answer', () => {
  render(<Column node={node} onFollowUp={() => {}} />)
  expect(screen.getByText('Why is the sky blue?')).toBeInTheDocument()
  expect(screen.getByText(/Rayleigh scattering/)).toBeInTheDocument()
})

test('submitting the follow-up bar calls onFollowUp with the text', async () => {
  const onFollowUp = vi.fn()
  render(<Column node={node} onFollowUp={onFollowUp} />)
  const input = screen.getByPlaceholderText(/follow-up/i)
  await userEvent.type(input, 'What about sunsets?{Enter}')
  expect(onFollowUp).toHaveBeenCalledWith('r1', 'What about sunsets?')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run components/Column.test.tsx`
Expected: FAIL — cannot find module './Column'.

- [ ] **Step 3: Replace `app/globals.css` with the Quiet Canvas theme**

```css
:root {
  --field: #f4f4f2;
  --card: #ffffff;
  --hairline: #e3e3df;
  --ink: #1a1a18;
  --ink-muted: #6b6b66;
  --radius: 12px;
  --col-width: 380px;
  --bar-height: 72px;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background: var(--field);
  color: var(--ink);
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}

.column {
  flex: 0 0 var(--col-width);
  display: flex;
  flex-direction: column;
  background: var(--card);
  border: 1px solid var(--hairline);
  border-left: 3px solid var(--accent, var(--hairline));
  border-radius: var(--radius);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
  overflow: hidden;
  max-height: 100%;
}

.column__title {
  font-weight: 700;
  font-size: 15px;
  line-height: 1.35;
  padding: 16px 16px 12px;
  border-bottom: 1px solid var(--hairline);
}

.column__lineage {
  font-size: 11px;
  color: var(--accent, var(--ink-muted));
  padding: 12px 16px 0;
}

.column__answer {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 14px 16px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-muted);
  white-space: pre-wrap;
}

.column__answer[data-status="error"] { color: #b4453a; }

.column__bar {
  border-top: 1px solid var(--hairline);
  padding: 10px;
}

.column__bar input,
.global-bar input {
  width: 100%;
  border: 1px solid var(--hairline);
  border-radius: 8px;
  padding: 10px 12px;
  font: inherit;
  font-size: 13px;
  background: var(--field);
  color: var(--ink);
  outline: none;
}

.column__bar input:focus,
.global-bar input:focus {
  border-color: var(--ink);
  background: var(--card);
}
```

- [ ] **Step 4: Implement `components/Column.tsx`**

```tsx
'use client'

import { useState, type FormEvent } from 'react'
import { accentForIndex } from '@/lib/accents'
import type { ConvNode } from '@/lib/conversation'

export function Column({
  node,
  onFollowUp,
}: {
  node: ConvNode
  onFollowUp: (parentId: string, question: string) => void
}) {
  const [text, setText] = useState('')
  const accent = accentForIndex(node.accentIndex)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    onFollowUp(node.id, q)
    setText('')
  }

  return (
    <section
      className="column"
      style={{ ['--accent' as string]: accent }}
    >
      {node.parentId && <div className="column__lineage">↳ follow-up</div>}
      <h2 className="column__title">{node.question}</h2>
      <div className="column__answer" data-status={node.status}>
        {node.answer}
        {node.status === 'streaming' && <span aria-hidden> ▌</span>}
      </div>
      <form className="column__bar" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask a follow-up…"
          aria-label="Ask a follow-up"
        />
      </form>
    </section>
  )
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run components/Column.test.tsx`
Expected: PASS (2 tests).

- [ ] **Step 6: Commit**

```bash
git add app/globals.css components/Column.tsx components/Column.test.tsx
git commit -m "feat: Quiet Canvas theme and Column component"
```

---

## Task 7: ColumnCanvas + GlobalBar

> **Engage `frontend-design:frontend-design` for this task** for the canvas layout, scroll feel, and the fixed global bar treatment.

**Files:**
- Create: `components/ColumnCanvas.tsx`
- Create: `components/GlobalBar.tsx`
- Modify: `app/globals.css` (append)
- Test: `components/ColumnCanvas.test.tsx`, `components/GlobalBar.test.tsx`

- [ ] **Step 1: Write the failing tests**

`components/GlobalBar.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { GlobalBar } from './GlobalBar'

test('submitting a new question calls onAsk and clears the input', async () => {
  const onAsk = vi.fn()
  render(<GlobalBar onAsk={onAsk} />)
  const input = screen.getByPlaceholderText(/ask anything/i)
  await userEvent.type(input, 'How do plants grow?{Enter}')
  expect(onAsk).toHaveBeenCalledWith('How do plants grow?')
  expect((input as HTMLInputElement).value).toBe('')
})
```

`components/ColumnCanvas.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ColumnCanvas } from './ColumnCanvas'
import type { ConvNode } from '@/lib/conversation'

function node(id: string, question: string, parentId: string | null): ConvNode {
  return {
    id, parentId, rootId: parentId ?? id, accentIndex: 0,
    question, answer: 'A', status: 'done',
  }
}

test('renders columns in the given order', () => {
  const nodes = {
    r1: node('r1', 'First', null),
    c1: node('c1', 'Second', 'r1'),
  }
  render(
    <ColumnCanvas nodes={nodes} order={['r1', 'c1']} onFollowUp={() => {}} />,
  )
  const titles = screen.getAllByRole('heading', { level: 2 })
  expect(titles.map((t) => t.textContent)).toEqual(['First', 'Second'])
})

test('shows an empty-state hint when there are no columns', () => {
  render(<ColumnCanvas nodes={{}} order={[]} onFollowUp={() => {}} />)
  expect(screen.getByText(/ask a question to begin/i)).toBeInTheDocument()
})
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run components/GlobalBar.test.tsx components/ColumnCanvas.test.tsx`
Expected: FAIL — cannot find modules.

- [ ] **Step 3: Implement `components/GlobalBar.tsx`**

```tsx
'use client'

import { useState, type FormEvent } from 'react'

export function GlobalBar({ onAsk }: { onAsk: (question: string) => void }) {
  const [text, setText] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    onAsk(q)
    setText('')
  }
  return (
    <form className="global-bar" onSubmit={submit}>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask anything to start a new thread…"
        aria-label="Ask anything"
      />
    </form>
  )
}
```

- [ ] **Step 4: Implement `components/ColumnCanvas.tsx`**

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { Column } from './Column'
import type { ConvNode } from '@/lib/conversation'

export function ColumnCanvas({
  nodes,
  order,
  onFollowUp,
}: {
  nodes: Record<string, ConvNode>
  order: string[]
  onFollowUp: (parentId: string, question: string) => void
}) {
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', inline: 'end' })
  }, [order.length])

  if (order.length === 0) {
    return (
      <div className="canvas canvas--empty">
        <p>Ask a question to begin.</p>
      </div>
    )
  }

  return (
    <div className="canvas">
      {order.map((id) => (
        <Column key={id} node={nodes[id]} onFollowUp={onFollowUp} />
      ))}
      <div ref={endRef} aria-hidden />
    </div>
  )
}
```

- [ ] **Step 5: Append canvas + global-bar styles to `app/globals.css`**

```css
.canvas {
  display: flex;
  gap: 16px;
  align-items: stretch;
  height: calc(100vh - var(--bar-height));
  padding: 20px 20px 8px;
  overflow-x: auto;
  overflow-y: hidden;
}

.canvas--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-muted);
}

.global-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  height: var(--bar-height);
  display: flex;
  align-items: center;
  padding: 0 20px;
  background: rgba(244, 244, 242, 0.85);
  backdrop-filter: blur(8px);
  border-top: 1px solid var(--hairline);
}

.global-bar input { max-width: 640px; margin: 0 auto; }
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run components/GlobalBar.test.tsx components/ColumnCanvas.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 7: Commit**

```bash
git add components/ColumnCanvas.tsx components/GlobalBar.tsx components/ColumnCanvas.test.tsx components/GlobalBar.test.tsx app/globals.css
git commit -m "feat: ColumnCanvas with scroll-into-view and fixed GlobalBar"
```

---

## Task 8: Wire up the page

> **Engage `frontend-design:frontend-design` for final polish** of the overall page composition once it runs.

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx` (set title/metadata only if needed)

- [ ] **Step 1: Replace `app/page.tsx`**

```tsx
'use client'

import { ColumnCanvas } from '@/components/ColumnCanvas'
import { GlobalBar } from '@/components/GlobalBar'
import { useConversation } from '@/hooks/useConversation'

export default function Home() {
  const { nodes, order, ask, askFollowUp } = useConversation()
  return (
    <main>
      <ColumnCanvas nodes={nodes} order={order} onFollowUp={askFollowUp} />
      <GlobalBar onAsk={ask} />
    </main>
  )
}
```

- [ ] **Step 2: Run the full test suite**

Run: `npm test`
Expected: PASS (all tests across lib, hooks, components, api).

- [ ] **Step 3: Manual verification — run the dev server**

```bash
npm run dev
```

Open http://localhost:3000 and confirm:
- Typing in the bottom global bar spawns a root column whose answer streams in.
- Each column's follow-up bar spawns a child column to its right, sharing the family accent.
- A second global-bar question starts a new family with a different accent.
- New columns scroll into view.

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx app/layout.tsx
git commit -m "feat: wire ColumnCanvas + GlobalBar into the page"
```

---

## Task 9: Verification pass

- [ ] **Step 1:** Run `npm test` — all green.
- [ ] **Step 2:** Run `npm run build` — Next.js production build succeeds with no type errors.
- [ ] **Step 3:** Engage `frontend-design:frontend-design` for a final review of the running app against the Quiet Canvas spec (spacing, type scale, motion, focus/hover states, accent connectors between parent and child). Apply refinements, keeping structural classnames and tests intact.
- [ ] **Step 4:** Re-run `npm test` after polish to confirm nothing broke. Commit any changes.

```bash
git add -A
git commit -m "polish: frontend-design refinement pass"
```

---

## Notes for the implementer

- **TDD:** every task writes the test first, watches it fail, then implements.
- **The API seam** is the single function `generateAnswer` in `app/api/ask/route.ts`. Wiring a real Claude call means replacing only that function's body (and reading the key from a server env var); the streaming contract and all UI stay unchanged.
- **Context isolation** is the load-bearing behavior — `buildMessages` must only ever walk the root→node path. The sibling-isolation test guards this.
