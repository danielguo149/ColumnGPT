import { afterEach, beforeEach, expect, test } from 'vitest'
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
} from './settings'

beforeEach(() => localStorage.clear())
afterEach(() => localStorage.clear())

test('loadSettings returns defaults when nothing is stored', () => {
  expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
})

test('saveSettings round-trips through loadSettings', () => {
  const next: Settings = {
    apiKey: 'sk-test',
    model: 'deepseek-reasoner',
    systemPrompt: 'Be terse.',
    displayName: 'Dan',
    accentColor: '#3f9e7c',
  }
  saveSettings(next)
  expect(loadSettings()).toEqual(next)
})

test('loadSettings merges partial stored data over defaults', () => {
  localStorage.setItem('column-llm-settings', JSON.stringify({ displayName: 'Dan' }))
  const s = loadSettings()
  expect(s.displayName).toBe('Dan')
  expect(s.model).toBe(DEFAULT_SETTINGS.model)
})

test('loadSettings falls back to defaults on malformed JSON', () => {
  localStorage.setItem('column-llm-settings', '{not json')
  expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
})
