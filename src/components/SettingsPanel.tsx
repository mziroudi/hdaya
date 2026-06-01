import { useState, useEffect, useCallback } from 'react'
import { useStore } from '../store'
import { persistSettings } from '../hooks/useSettings'
import { Icon } from './Icon'
import { PROVIDER_OPTIONS, providerLabel } from '@/lib/providers'
import type { Settings, LLMProvider } from '../types'
import { NIM_OPENAI_COMPATIBLE_BASE } from '../lib/nim'
import { OPENROUTER_API_BASE } from '../lib/openrouter'
import { testLlmConnection } from '@/lib/testLlmConnection'
import { MCPServersSection } from './MCPServersSection'

function settingsEqual(a: Settings, b: Settings): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

export function SettingsPanel() {
  const settings = useStore((s) => s.settings)
  const setShowSettings = useStore((s) => s.setShowSettings)
  const [draft, setDraft] = useState<Settings>(settings)
  const [editingKey, setEditingKey] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)
  const [testMessage, setTestMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  useEffect(() => {
    setDraft(settings)
    setEditingKey(false)
  }, [settings])

  const handleSave = useCallback(
    async (next: Settings = draft) => {
      setSaveError(null)
      try {
        await persistSettings(next)
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : 'Could not save settings')
        throw err
      }
    },
    [draft],
  )

  const handleClose = async () => {
    if (!settingsEqual(draft, settings)) {
      try {
        await handleSave(draft)
      } catch {
        return
      }
    }
    setShowSettings(false)
  }

  const updateLLM = (field: string, value: string) => {
    setDraft((d) => ({
      ...d,
      llm: { ...d.llm, [field]: value },
    }))
  }

  const handleProviderChange = (provider: LLMProvider) => {
    const p = PROVIDER_OPTIONS.find((pr) => pr.id === provider)
    setDraft((d) => ({
      ...d,
      llm: { ...d.llm, provider, model: p?.defaultModel || d.llm.model },
    }))
  }

  const maskedKey = draft.llm.apiKey
    ? '•'.repeat(Math.min(16, draft.llm.apiKey.length))
    : 'Not set'

  const runConnectionTest = async () => {
    setTesting(true)
    setTestMessage(null)
    try {
      const result = await testLlmConnection(draft.llm)
      setTestMessage({ type: result.ok ? 'success' : 'error', text: result.message })
    } catch (err) {
      setTestMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Connection test failed.',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="settings-shell">
      <header className="hdaya-header" data-tauri-drag-region>
        <div className="hdaya-header-left">
          <button type="button" className="hdaya-icon-btn" onClick={() => void handleClose()} aria-label="Back">
            <Icon name="arrow_back" size={20} />
          </button>
          <span className="hdaya-brand">Settings</span>
        </div>
        <button type="button" className="hdaya-icon-btn active" aria-label="Settings">
          <Icon name="tune" filled />
        </button>
      </header>

      <main className="settings-scroll">
        <section className="settings-section">
          <h2>API Keys</h2>
          {editingKey ? (
            <div className="onboarding-field">
              <label>{providerLabel(draft.llm.provider)} key</label>
              <input
                type="password"
                className="setting-input"
                placeholder="Enter API key"
                value={draft.llm.apiKey}
                onChange={(e) => updateLLM('apiKey', e.target.value)}
                autoFocus
              />
              <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={() => setEditingKey(false)}>
                Done
              </button>
            </div>
          ) : (
            <div className="settings-card">
              <div>
                <div className="title">{providerLabel(draft.llm.provider)} Key</div>
                <div className="sub">{maskedKey}</div>
              </div>
              <button type="button" className="btn-edit" onClick={() => setEditingKey(true)}>
                Edit
              </button>
            </div>
          )}
        </section>

        <section className="settings-section">
          <h2>Model</h2>
          <div className="setting-select-wrap">
            <select
              className="setting-select"
              value={draft.llm.model}
              onChange={(e) => updateLLM('model', e.target.value)}
            >
              {PROVIDER_OPTIONS.filter((p) => p.id === draft.llm.provider).map((p) => (
                <option key={p.id} value={p.defaultModel}>
                  {p.defaultModel}
                </option>
              ))}
              <option value={draft.llm.model}>{draft.llm.model}</option>
            </select>
            <span className="chevron">
              <Icon name="unfold_more" />
            </span>
          </div>
          <div className="onboarding-field" style={{ marginTop: 12 }}>
            <label>Custom model id</label>
            <input
              type="text"
              className="setting-input"
              value={draft.llm.model}
              onChange={(e) => updateLLM('model', e.target.value)}
            />
          </div>
        </section>

        <section className="settings-section">
          <button
            type="button"
            className="btn-secondary"
            style={{ width: '100%' }}
            disabled={testing || (draft.llm.provider !== 'ollama' && !draft.llm.apiKey?.trim())}
            onClick={() => void runConnectionTest()}
          >
            {testing ? 'Testing…' : 'Test API connection'}
          </button>
          {testMessage && (
            <p className={`onboarding-status onboarding-status--${testMessage.type}`} style={{ marginTop: 10 }}>
              {testMessage.text}
            </p>
          )}
        </section>

        <section className="settings-section">
          <h2>Provider</h2>
          <div className="provider-list">
            {PROVIDER_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`provider-card ${draft.llm.provider === p.id ? 'selected' : ''}`}
                onClick={() => handleProviderChange(p.id)}
              >
                <div className="provider-card-left">
                  <div className="provider-icon-box">
                    <Icon name={p.icon} filled={draft.llm.provider === p.id} />
                  </div>
                  <div>
                    <div className="name">{p.label}</div>
                    <div className="model-tag">{p.modelLabel}</div>
                  </div>
                </div>
                <div className="radio-outer">
                  {draft.llm.provider === p.id && <div className="radio-inner" />}
                </div>
              </button>
            ))}
          </div>
        </section>

        {(draft.llm.provider === 'ollama' ||
          draft.llm.provider === 'openai' ||
          draft.llm.provider === 'nim' ||
          draft.llm.provider === 'openrouter') && (
          <section className="settings-section">
            <h2>Base URL</h2>
            <input
              type="text"
              className="setting-input"
              placeholder={
                draft.llm.provider === 'ollama'
                  ? 'http://localhost:11434'
                  : draft.llm.provider === 'nim'
                    ? NIM_OPENAI_COMPATIBLE_BASE
                    : draft.llm.provider === 'openrouter'
                      ? OPENROUTER_API_BASE
                      : 'https://api.openai.com/v1'
              }
              value={draft.llm.baseUrl || ''}
              onChange={(e) => updateLLM('baseUrl', e.target.value)}
            />
          </section>
        )}

        <MCPServersSection
          servers={draft.mcpServers}
          onChange={(mcpServers) => setDraft((d) => ({ ...d, mcpServers }))}
        />

        <section className="settings-section">
          <h2>Preferences</h2>
          <div className="toggle-row">
            <span>Auto-screenshot on Ctrl+Space</span>
            <label className="toggle">
              <input
                type="checkbox"
                checked={draft.screenshotOnSummon}
                onChange={(e) => setDraft((d) => ({ ...d, screenshotOnSummon: e.target.checked }))}
              />
              <span className="toggle-track" />
            </label>
          </div>
          <div className="toggle-row">
            <span>Show screenshot in context strip</span>
            <label className="toggle">
              <input
                type="checkbox"
                checked={draft.showScreenshotPreview}
                onChange={(e) => setDraft((d) => ({ ...d, showScreenshotPreview: e.target.checked }))}
              />
              <span className="toggle-track" />
            </label>
          </div>
        </section>

        <section className="settings-section">
          <h2>Shortcuts</h2>
          <div className="settings-card">
            <span>Summon Hdaya</span>
            <div className="shortcut-keys">
              <kbd>Ctrl</kbd>
              <span>+</span>
              <kbd>Space</kbd>
            </div>
          </div>
        </section>

        {saveError && <p className="settings-save-error">{saveError}</p>}

        <div className="settings-version">
          <div>HDAYA SYSTEM V1.2.0</div>
          <div className="sub">PREMIUM UTILITY OVERLAY</div>
        </div>
      </main>

      <footer className="hdaya-footer">
        <div className="links">
          <span className="hint" style={{ color: 'var(--tertiary)' }}>
            Shortcuts
          </span>
          <span>Docs</span>
        </div>
        <span>Enter to Send • Cmd+K for Tools</span>
      </footer>
    </div>
  )
}
