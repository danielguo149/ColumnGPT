# Column LLM — Design Spec

**Date:** 2026-06-19
**Status:** Approved for planning

## Summary

A Next.js single-page app that reimagines the LLM chat interface: instead of one
vertically-scrolling conversation, each question spawns a **column**. Columns form
a branching tree laid out left-to-right; the strip scrolls horizontally. This is a
UI prototype with a clean, server-side API seam so a real LLM can be wired in later
without touching the UI.

## Goals

- Test the column-per-question interaction model.
- Support branching follow-ups with correct, isolated context per branch.
- Look sleek and modern: calm, light, monochrome ("Quiet Canvas").
- Keep the LLM call behind a single seam that's trivial to make real.

## Non-Goals (v1)

- Real LLM calls (stubbed; seam left in place).
- Persistence / saving / reloading sessions.
- Auth.
- Editing or deleting columns; collapsing branches.
- Mobile / responsive layout (desktop horizontal-scroll only).

## Visual Direction — "Quiet Canvas"

- Field background: warm gray `#f4f4f2`.
- Columns: crisp white cards `#ffffff`, 1px hairline border `#e3e3df`, soft shadow,
  ~12px radius.
- Ink: near-black `#1a1a18` for titles, muted gray `#6b6b66` for body.
- Typography: system sans-serif throughout. Question titles bold.
- Generous whitespace; minimal chrome.
- **Branch families:** each root column is assigned one subtle muted accent from a
  small restrained palette. The accent is used only for that family's left-border
  and parent→child connector, so families are distinguishable without adding noise.

## Core Interaction Model

- A **column is one Q→A node**: bolded question title at top, answer body in the
  middle, a follow-up input bar at the bottom.
- Typing into a column's follow-up bar spawns a **child column** immediately to the
  right of that column's subtree (tree-grouped ordering). The child's LLM context is
  the full conversation chain from the root down through its parent.
- A **persistent global bar**, fixed across the bottom of the screen, spawns a new
  **root** column — a new family with a new accent.
- The column whose bar you type into *is* the selector for what the follow-up
  attaches to. No separate target picker.
- Sibling branches never share context with each other.
- When a new column (root or child) is created, the canvas auto-scrolls it into view
  and focuses its input.

### Layout / ordering (tree-grouped)

- Columns render left-to-right in a flattened pre-order traversal of the tree: a
  node is immediately followed by its descendants before any later sibling/root.
- Inserting a child places it directly after the parent's existing subtree, so
  related columns stay adjacent.
- A shared colored left-border marks a branch family; a connector indicates the
  parent→child link.

## Architecture

### Components

- **`ColumnCanvas`** — horizontal scroll container. Owns the flattened column order
  and scroll-into-view behavior.
- **`Column`** — renders one node: title, answer body (markdown + simulated
  typewriter streaming), and the follow-up bar. Emits "ask follow-up" events.
- **`GlobalBar`** — fixed-bottom input that creates a new root column.

### State / logic — `lib/conversation.ts`

- Node shape: `{ id, parentId, rootId, question, answer, status }`
  where `status ∈ { streaming, done, error }`.
- Tree stored as a flat map of nodes keyed by `id`.
- `addRoot(question)` → creates a root node (new `rootId`, new accent).
- `addChild(parentId, question)` → creates a child node.
- `getContext(nodeId)` → returns the ordered chain of `{question, answer}` pairs
  from the root down to (and including) the node's parent, formatted as the
  `messages` array for the API.
- `flattenOrder()` → pre-order traversal producing the left-to-right column list.

### API seam — `app/api/ask/route.ts`

- Accepts `{ messages: {role, content}[] }`.
- v1: returns a canned answer, streamed token-by-token to simulate a real model
  (fake stream so the UI's streaming path is exercised).
- Later: replace the body with a real Claude API call. The API key stays server-side
  (Next.js route handler); the UI contract does not change.

## Data Flow

1. User submits text in a follow-up bar or the global bar.
2. A node is created with `status: streaming` and inserted into the tree.
3. The client calls `/api/ask` with `getContext(node)`.
4. Tokens stream into the node's `answer`; on completion `status: done`
   (`error` on failure, with a retry affordance).
5. All state is client-side React; nothing is persisted in v1.

## Testing

- `lib/conversation.ts` is pure and unit-tested: ordering (`flattenOrder`),
  context-chain correctness (`getContext` includes only the root→parent path and
  excludes sibling branches), and root/child creation.
- Component-level: a follow-up spawns a child adjacent to its parent; the global bar
  spawns a new root family; new columns scroll into view and focus.
- API route: returns a streamed response for a given `messages` payload.

## Open Questions

None blocking. Real-model wiring, persistence, and mobile are deferred by design.

---

# v2 Addendum (2026-06-19)

After seeing v1 running, three changes:

## 1. Flat visual redesign ("too AI" → reference-matched)
Replace the rounded/soft-shadow "Quiet Canvas" surface with a flat, brutalist-minimal
system matching the user's reference (Tlon/Urbit-style):
- Sharp corners (no border-radius), 1px solid near-black borders (`#111417`).
- No drop shadows, no gradients, no blur.
- Cool pale field (`#eef0f2`), pure-white cards, monochrome ink.
- Color used ONLY for small status dots (live = orange `#e8833a`, done = green `#3f9e7c`)
  and the user's chosen accent.
- A thin top toolbar (logo, "Columns", thread count, Settings link, + New).
- Monospace for labels/breadcrumbs; system sans for content.

## 2. Branch-depth disambiguation (breadcrumb + depth tag)
Each column header shows the full ancestor breadcrumb chain
(`root › … › parent › this`, current segment emphasized) plus a depth tag `L{n}`
(root = L0). This makes a follow-up-to-the-root (L1) visually distinct from a
follow-up-of-a-follow-up (L2). New pure helper `getChain(nodes, nodeId)` →
`{ questions: string[], depth: number }`.

## 3. Settings page + real DeepSeek wiring
- `/settings` route with a form persisted to `localStorage` (`lib/settings.ts`
  + `useSettings` hook). Fields: `apiKey`, `model` (`deepseek-chat` |
  `deepseek-reasoner`), `systemPrompt`, `displayName`, `accentColor`.
- The API key lives ONLY in `localStorage`; it is sent to the local `/api/ask`
  route per request (header `x-api-key`) and never committed or persisted server-side.
- `/api/ask` now calls DeepSeek (`https://api.deepseek.com/chat/completions`,
  OpenAI-compatible, streaming SSE) when a key is present, transforming the SSE
  `delta.content` stream into the plain-text stream the client already consumes.
  System prompt + display name are prepended as a system message. When no key is
  set, it falls back to the v1 stub so the UI still works.
- `accentColor` drives the live-status dot / active accents on the client.

Out of scope still: auth, server-side persistence, multi-user, mobile.
