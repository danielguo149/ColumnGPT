import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { BoardMenu } from './BoardMenu'
import { makeBoard } from '@/lib/boards'

const boards = [makeBoard('b1', 'Work'), makeBoard('b2', 'Trip')]

function setup(overrides = {}) {
  const props = {
    boards,
    activeId: 'b1',
    onSwitch: vi.fn(),
    onCreate: vi.fn(),
    onRename: vi.fn(),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<BoardMenu {...props} />)
  return props
}

test('lists all boards', () => {
  setup()
  expect(screen.getByText('Work')).toBeInTheDocument()
  expect(screen.getByText('Trip')).toBeInTheDocument()
})

test('clicking a board switches to it and closes', async () => {
  const props = setup()
  await userEvent.click(screen.getByText('Trip'))
  expect(props.onSwitch).toHaveBeenCalledWith('b2')
  expect(props.onClose).toHaveBeenCalled()
})

test('+ New board creates a board', async () => {
  const props = setup()
  await userEvent.click(screen.getByText('+ New board'))
  expect(props.onCreate).toHaveBeenCalled()
})

test('rename flow commits the new name on Enter', async () => {
  const props = setup()
  await userEvent.click(screen.getByLabelText('Rename Work'))
  const input = screen.getByLabelText('Rename board')
  await userEvent.clear(input)
  await userEvent.type(input, 'Research{Enter}')
  expect(props.onRename).toHaveBeenCalledWith('b1', 'Research')
})

test('delete calls onDelete for that board', async () => {
  const props = setup()
  await userEvent.click(screen.getByLabelText('Delete Trip'))
  expect(props.onDelete).toHaveBeenCalledWith('b2')
})
