'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useSettings } from '@/hooks/useSettings'
import { MODELS } from '@/lib/settings'

export default function SettingsPage() {
  const { settings, update, loaded } = useSettings()
  const [savedAt, setSavedAt] = useState(0)

  // update() already persists on every change; this button is a confirmation.
  const confirm = () => setSavedAt((n) => n + 1)

  return (
    <main style={{ ['--accent' as string]: settings.accentColor }}>
      <header className="toolbar">
        <span className="toolbar__logo" aria-hidden />
        <span className="toolbar__brand">Columns</span>
        <span className="toolbar__spacer" />
        <Link className="toolbar__link" href="/">
          ← Back
        </Link>
      </header>

      <div className="settings">
        <h1>Settings</h1>
        <p className="settings__sub">
          Stored only in this browser. Your API key never leaves your machine
          except to call DeepSeek.
        </p>

        {!loaded ? (
          <p className="settings__sub">Loading…</p>
        ) : (
          <>
            <label className="field">
              <span className="field__label">DeepSeek API key</span>
              <span className="field__hint">
                Used for real, streamed answers. Leave blank to use placeholder
                responses.
              </span>
              <input
                className="field-input"
                type="password"
                value={settings.apiKey}
                onChange={(e) => update({ apiKey: e.target.value })}
                placeholder="sk-…"
                aria-label="DeepSeek API key"
              />
            </label>

            <label className="field">
              <span className="field__label">Model</span>
              <span className="field__hint">Which DeepSeek model answers.</span>
              <select
                className="field-select"
                value={settings.model}
                onChange={(e) =>
                  update({ model: e.target.value as (typeof MODELS)[number] })
                }
                aria-label="Model"
              >
                {MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="field__label">System prompt</span>
              <span className="field__hint">
                Prepended to every conversation — set tone, role, or style.
              </span>
              <textarea
                className="field-textarea"
                value={settings.systemPrompt}
                onChange={(e) => update({ systemPrompt: e.target.value })}
                placeholder="You are a concise, plain-spoken assistant."
                aria-label="System prompt"
              />
            </label>

            <label className="field">
              <span className="field__label">Display name</span>
              <span className="field__hint">
                Shared with the model so it can address you.
              </span>
              <input
                className="field-input"
                value={settings.displayName}
                onChange={(e) => update({ displayName: e.target.value })}
                placeholder="Your name"
                aria-label="Display name"
              />
            </label>

            <label className="field">
              <span className="field__label">Accent color</span>
              <span className="field__hint">
                Used for active states and focus rings.
              </span>
              <div className="field__row">
                <input
                  className="swatch"
                  type="color"
                  value={settings.accentColor}
                  onChange={(e) => update({ accentColor: e.target.value })}
                  aria-label="Accent color"
                />
                <span className="settings__sub" style={{ margin: 0 }}>
                  {settings.accentColor}
                </span>
              </div>
            </label>

            <div className="settings__actions">
              <button className="btn" type="button" onClick={confirm}>
                Saved
              </button>
              {savedAt > 0 && (
                <span className="settings__saved">Settings saved ✓</span>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  )
}
