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
