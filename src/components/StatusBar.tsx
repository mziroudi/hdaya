import { Settings, Loader2 } from 'lucide-react'
import { useStore } from '../store'

export function StatusBar() {
  const isStreaming = useStore((s) => s.isStreaming)
  const settings = useStore((s) => s.settings)
  const setShowSettings = useStore((s) => s.setShowSettings)
  const showSettings = useStore((s) => s.showSettings)

  return (
    <div className="status-bar">
      <span className="model-name">{settings.llm.model || 'no model'}</span>
      <div className={`streaming-indicator ${isStreaming ? 'active' : ''}`}>
        {isStreaming && <Loader2 size={12} className="spin" />}
        <span>{isStreaming ? 'running' : 'ready'}</span>
      </div>
      <button
        className="settings-btn"
        onClick={() => setShowSettings(!showSettings)}
        aria-label="Settings"
        type="button"
      >
        <Settings size={14} />
      </button>
    </div>
  )
}
