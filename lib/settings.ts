export const MODELS = ['deepseek-chat', 'deepseek-reasoner'] as const
export type Model = (typeof MODELS)[number]

export interface Settings {
  apiKey: string
  model: Model
  systemPrompt: string
  displayName: string
  accentColor: string
}

export const DEFAULT_SETTINGS: Settings = {
  apiKey: '',
  model: 'deepseek-chat',
  systemPrompt: '',
  displayName: '',
  accentColor: '#e8833a',
}

const STORAGE_KEY = 'column-llm-settings'

// Load settings from localStorage, merged over defaults. Safe on the server
// (returns defaults) and against malformed/partial stored JSON.
export function loadSettings(): Settings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<Settings>
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: Settings): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}
