import { useState } from 'react'
import { Icon } from './Icon'
import { useStore } from '../store'
import { persistSettings } from '../hooks/useSettings'
import { PROVIDER_OPTIONS } from '@/lib/providers'
import { testLlmConnection } from '@/lib/testLlmConnection'
import type { LLMProvider, LLMConfig } from '../types'

const STEP_LABELS = ['01/03', '02/03', '03/03'] as const

export function Onboarding() {
  const [step, setStep] = useState(0)
  const settings = useStore((s) => s.settings)
  const [provider, setProvider] = useState<LLMProvider>(settings.llm.provider || 'anthropic')
  const [apiKey, setApiKey] = useState(settings.llm.apiKey || '')
  const [model, setModel] = useState(
    settings.llm.model || PROVIDER_OPTIONS.find((p) => p.id === provider)?.defaultModel || '',
  )
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ type: 'error' | 'success'; text: string } | null>(null)
  const [testPassed, setTestPassed] = useState(false)

  const selected = PROVIDER_OPTIONS.find((p) => p.id === provider)!

  const llmConfig = (): LLMConfig => ({
    provider,
    apiKey: apiKey.trim(),
    model: model.trim() || selected.defaultModel,
    baseUrl: settings.llm.baseUrl,
  })

  const buildSettings = () => ({
    ...settings,
    llm: llmConfig(),
  })

  const selectProvider = (id: LLMProvider) => {
    setProvider(id)
    const p = PROVIDER_OPTIONS.find((x) => x.id === id)!
    setModel(p.defaultModel)
    setTestPassed(false)
    setStatus(null)
  }

  const executeTest = async (): Promise<boolean> => {
    setStatus(null)
    try {
      const result = await testLlmConnection(llmConfig())
      if (result.ok) {
        setStatus({ type: 'success', text: result.message })
        setTestPassed(true)
        return true
      }
      setStatus({ type: 'error', text: result.message })
      setTestPassed(false)
      return false
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Connection test failed.',
      })
      setTestPassed(false)
      return false
    }
  }

  const runTest = async () => {
    setBusy(true)
    try {
      await executeTest()
    } finally {
      setBusy(false)
    }
  }

  const goNext = async () => {
    setStatus(null)

    if (step === 0) {
      setModel(selected.defaultModel)
      setStep(1)
      setTestPassed(false)
      return
    }

    if (step === 1) {
      if (provider !== 'ollama' && !apiKey.trim()) {
        setStatus({ type: 'error', text: 'Enter your API key to continue.' })
        return
      }

      setBusy(true)
      try {
        const passed = testPassed || (await executeTest())
        if (!passed) return

        await persistSettings(buildSettings())
        setStep(2)
        setTestPassed(false)
      } catch (err) {
        setStatus({
          type: 'error',
          text: err instanceof Error ? err.message : 'Could not save settings.',
        })
      } finally {
        setBusy(false)
      }
      return
    }

    setBusy(true)
    try {
      await persistSettings({
        ...buildSettings(),
        onboardingComplete: true,
      })
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not finish setup.',
      })
    } finally {
      setBusy(false)
    }
  }

  const goBack = () => {
    if (step > 0) {
      setStep(step - 1)
      setStatus(null)
      setTestPassed(false)
    }
  }

  const nextDisabled =
    busy ||
    (step === 1 && provider !== 'ollama' && !apiKey.trim())

  return (
    <div className="onboarding-shell hdaya-shell">
      <header className="onboarding-header" data-tauri-drag-region>
        <span className="hdaya-brand">Hdaya</span>
        <div className="onboarding-step-badge">
          <span>STEP</span>
          <span className="num">{STEP_LABELS[step]}</span>
        </div>
      </header>

      <main className="onboarding-main">
        {step === 0 && (
          <>
            <h1>Welcome to Hdaya</h1>
            <p className="subtitle">Select your primary intelligence engine to get started.</p>
            <div className="provider-list">
              {PROVIDER_OPTIONS.map((p) => {
                const isSelected = provider === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`provider-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectProvider(p.id)}
                  >
                    <div className="provider-card-left">
                      <div className="provider-icon-box">
                        <Icon name={p.icon} filled={isSelected} />
                      </div>
                      <div>
                        <div className="name">{p.label}</div>
                        <div className="model-tag">{p.modelLabel}</div>
                      </div>
                    </div>
                    <div className="radio-outer">{isSelected && <div className="radio-inner" />}</div>
                  </button>
                )
              })}
            </div>
            <div className="info-card">
              <Icon name="info" className="text-tertiary" size={16} />
              <p>
                You can switch providers anytime via <span className="mono">Cmd+K</span> during a session.
              </p>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h1>API key</h1>
            <p className="subtitle">
              {provider === 'ollama'
                ? 'Ollama runs locally — we will verify it is reachable.'
                : `Paste your ${selected.label} API key. It stays on this device.`}
            </p>
            {provider !== 'ollama' && (
              <div className="onboarding-field">
                <label>{selected.label} key</label>
                <input
                  type="password"
                  className="onboarding-input"
                  placeholder={
                    provider === 'nim'
                      ? 'nvapi-...'
                      : provider === 'openrouter'
                        ? 'sk-or-v1-...'
                        : provider === 'gemini'
                          ? 'AIza...'
                          : 'sk-...'
                  }
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value)
                    setTestPassed(false)
                    setStatus(null)
                  }}
                  autoFocus
                />
              </div>
            )}
            <div className="onboarding-actions-row">
              <button
                type="button"
                className="btn-secondary"
                disabled={busy || (provider !== 'ollama' && !apiKey.trim())}
                onClick={() => void runTest()}
              >
                {busy ? 'Testing…' : testPassed ? 'Test again' : 'Test connection'}
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h1>Model</h1>
            <p className="subtitle">Choose the model Hdaya uses by default.</p>
            <div className="onboarding-field">
              <label>Default model</label>
              <input
                type="text"
                className="onboarding-input"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                autoFocus
              />
            </div>
            <div className="info-card" style={{ marginTop: 24 }}>
              <Icon name="keyboard" size={16} />
              <p>
                Press <span className="mono">Ctrl+Space</span> anywhere to summon Hdaya.
              </p>
            </div>
          </>
        )}

        {status && (
          <p className={`onboarding-status onboarding-status--${status.type}`} role="alert">
            {status.text}
          </p>
        )}
      </main>

      <footer className="onboarding-footer">
        {step > 0 && (
          <button type="button" className="btn-text" onClick={goBack} disabled={busy}>
            BACK
          </button>
        )}
        <span className="esc">ESC TO CANCEL</span>
        <button type="button" className="btn-primary" onClick={() => void goNext()} disabled={nextDisabled}>
          {busy ? 'Please wait…' : step === 2 ? 'Finish' : 'Next'}
          {step < 2 && !busy && <Icon name="arrow_forward" size={18} />}
        </button>
      </footer>
    </div>
  )
}
