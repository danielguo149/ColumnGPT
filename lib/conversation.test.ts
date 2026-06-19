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
