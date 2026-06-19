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

test('focuses its follow-up input when it is the latest column', () => {
  render(<Column node={node} onFollowUp={() => {}} isLatest />)
  expect(screen.getByLabelText('Ask a follow-up')).toHaveFocus()
})

test('does not steal focus when it is not the latest column', () => {
  render(<Column node={node} onFollowUp={() => {}} />)
  expect(screen.getByLabelText('Ask a follow-up')).not.toHaveFocus()
})

test('submitting the follow-up bar calls onFollowUp with the text', async () => {
  const onFollowUp = vi.fn()
  render(<Column node={node} onFollowUp={onFollowUp} />)
  const input = screen.getByPlaceholderText(/follow-up/i)
  await userEvent.type(input, 'What about sunsets?{Enter}')
  expect(onFollowUp).toHaveBeenCalledWith('r1', 'What about sunsets?')
})
