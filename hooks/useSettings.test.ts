import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { useSettings } from './useSettings'
import { loadSettings } from '@/lib/settings'

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

test('update() patches settings and persists to localStorage', async () => {
  const { result } = renderHook(() => useSettings())
  await waitFor(() => expect(result.current.loaded).toBe(true))

  act(() => result.current.update({ displayName: 'Dan', apiKey: 'sk-x' }))

  expect(result.current.settings.displayName).toBe('Dan')
  expect(result.current.settings.apiKey).toBe('sk-x')
  // persisted
  expect(loadSettings().displayName).toBe('Dan')
})

test('loads previously stored settings after mount', async () => {
  localStorage.setItem(
    'column-llm-settings',
    JSON.stringify({ displayName: 'Stored' }),
  )
  const { result } = renderHook(() => useSettings())
  await waitFor(() => expect(result.current.settings.displayName).toBe('Stored'))
})
