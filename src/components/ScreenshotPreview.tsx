import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useStore } from '../store'

export function ScreenshotPreview() {
  const screenshot = useStore((s) => s.screenshot)
  const showPreview = useStore((s) => s.settings.showScreenshotPreview)
  const [collapsed, setCollapsed] = useState(false)

  if (!screenshot || !showPreview) return null

  return (
    <div className="screenshot-section">
      <button
        type="button"
        className="screenshot-toggle"
        onClick={() => setCollapsed(!collapsed)}
      >
        {collapsed ? <Eye size={12} /> : <EyeOff size={12} />}
        <span>{collapsed ? 'show frame' : 'hide frame'}</span>
      </button>
      {!collapsed && (
        <div className="screenshot-preview">
          <img
            src={`data:image/png;base64,${screenshot}`}
            alt="Screen capture"
          />
        </div>
      )}
    </div>
  )
}
