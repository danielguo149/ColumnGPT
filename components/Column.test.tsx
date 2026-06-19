import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { Column } from './Column'
import type { Chain, ConvNode } from '@/lib/conversation'

const node: ConvNode = {
  id: 'r1',
  parentId: null,
  rootId: 'r1',
  accentIndex: 0,
  question: 'Why is the sky blue?',
  answer: 'Rayleigh scattering.',
  status: 'done',
}

const rootChain: Chain = { questions: ['Why is the sky blue?'], depth: 0 }

test('renders the question as the bolded title and the answer', () => {
  render(<Column node={node} chain={rootChain} onFollowUp={() => {}} />)
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    'Why is the sky blue?',
  )
  expect(screen.getByText(/Rayleigh scattering/)).toBeInTheDocument()
})

test('shows the depth tag and ancestor breadcrumb', () => {
  const childNode: ConvNode = {
    ...node,
    id: 'c1',
    parentId: 'r1',
    question: 'What about sunsets?',
  }
  const chain: Chain = {
    questions: ['Why is the sky blue?', 'What about sunsets?'],
    depth: 1,
  }
  render(<Column node={childNode} chain={chain} onFollowUp={() => {}} />)
  expect(screen.getByText('L1')).toBeInTheDocument()
  // The parent question appears as an ancestor breadcrumb segment.
  expect(screen.getByText('Why is the sky blue?')).toBeInTheDocument()
})

test('focuses its follow-up input when it is the latest column', () => {
  render(<Column node={node} chain={rootChain} onFollowUp={() => {}} isLatest />)
  expect(screen.getByLabelText('Ask a follow-up')).toHaveFocus()
})

test('does not steal focus when it is not the latest column', () => {
  render(<Column node={node} chain={rootChain} onFollowUp={() => {}} />)
  expect(screen.getByLabelText('Ask a follow-up')).not.toHaveFocus()
})

test('submitting the follow-up bar calls onFollowUp with the text', async () => {
  const onFollowUp = vi.fn()
  render(<Column node={node} chain={rootChain} onFollowUp={onFollowUp} />)
  const input = screen.getByPlaceholderText(/follow-up/i)
  await userEvent.type(input, 'What about sunsets?{Enter}')
  expect(onFollowUp).toHaveBeenCalledWith('r1', 'What about sunsets?')
})
