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
