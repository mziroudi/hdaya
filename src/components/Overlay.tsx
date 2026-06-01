import { useEffect, useCallback } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { ChatHistory } from './ChatHistory'
import { ChatInput } from './ChatInput'
import { ContextStrip } from './ContextStrip'
import { SettingsPanel } from './SettingsPanel'
import { Icon } from './Icon'
import { useStore } from '../store'
import { formatModelName } from '@/lib/providers'

export function Overlay() {
  const isVisible = useStore((s) => s.isVisible)
  const showSettings = useStore((s) => s.showSettings)
  const setVisible = useStore((s) => s.setVisible)
  const setShowSettings = useStore((s) => s.setShowSettings)
  const detectedApp = useStore((s) => s.detectedApp)
  const isStreaming = useStore((s) => s.isStreaming)
  const settings = useStore((s) => s.settings)

  const dismiss = useCallback(async () => {
    setVisible(false)
    try {
      await getCurrentWindow().hide()
    } catch {
      // not in Tauri
    }
  }, [setVisible])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSettings) {
          setShowSettings(false)
        } else {
          void dismiss()
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [dismiss, showSettings, setShowSettings])

  if (!isVisible) return null

  if (showSettings) {
    return (
      <div className="hdaya-shell">
        <SettingsPanel />
      </div>
    )
  }

  return (
    <div className="hdaya-shell">
      <header className="hdaya-header" data-tauri-drag-region>
        <div className="hdaya-header-left">
          <span className="hdaya-brand">Hdaya</span>
          <span className="hdaya-divider-v" />
          <div className="hdaya-app-pill">
            <Icon name="terminal" size={14} />
            <span>{detectedApp || 'Desktop'}</span>
          </div>
        </div>
        <button
          type="button"
          className="hdaya-icon-btn"
          onClick={() => setShowSettings(true)}
          aria-label="Settings"
        >
          <Icon name="settings" />
        </button>
      </header>

      <div className="hdaya-body">
        <nav className="hdaya-rail" aria-label="Navigation">
          <button type="button" className="hdaya-rail-btn active" aria-label="Chat">
            <Icon name="psychology" filled />
          </button>
          <button type="button" className="hdaya-rail-btn" aria-label="History" disabled title="Coming soon">
            <Icon name="history" />
          </button>
          <button type="button" className="hdaya-rail-btn" aria-label="Context" disabled title="Coming soon">
            <Icon name="folder_open" />
          </button>
          <button
            type="button"
            className="hdaya-rail-btn"
            aria-label="Settings"
            onClick={() => setShowSettings(true)}
          >
            <Icon name="tune" />
          </button>
        </nav>

        <div className="hdaya-main">
          <div className="hdaya-model-bar">
            <div>
              <div className="label">Model</div>
              <div className="value">{formatModelName(settings.llm.model)}</div>
            </div>
            <div className={`hdaya-ready ${isStreaming ? 'streaming' : ''}`}>
              <span className="dot" />
              <span>{isStreaming ? 'Thinking' : 'Ready'}</span>
            </div>
          </div>

          <ChatHistory />

          <div className="hdaya-bottom">
            <ContextStrip />
            <ChatInput />
            <footer className="hdaya-footer">
              <span className="hint">Enter to Send • Cmd+K for Tools</span>
              <div className="links">
                <span>Shortcuts</span>
                <span>Docs</span>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </div>
  )
}
