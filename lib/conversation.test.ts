import { expect, test } from 'vitest'
import {
  createState,
  addRoot,
  addChild,
  flattenOrder,
  buildMessages,
  setAnswer,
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

import { getChain } from './conversation'

test('getChain returns root->node questions with depth', () => {
  let s = createState()
  s = addRoot(s, 'r1', 'Why blue?').state
  s = addChild(s, 'c1', 'r1', 'Sunsets?').state
  s = addChild(s, 'c2', 'c1', 'Why not green?').state

  expect(getChain(s.nodes, 'r1')).toEqual({ questions: ['Why blue?'], depth: 0 })
  expect(getChain(s.nodes, 'c1')).toEqual({
    questions: ['Why blue?', 'Sunsets?'],
    depth: 1,
  })
  expect(getChain(s.nodes, 'c2')).toEqual({
    questions: ['Why blue?', 'Sunsets?', 'Why not green?'],
    depth: 2,
  })
})
