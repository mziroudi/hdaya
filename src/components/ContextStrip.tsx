import { Icon } from './Icon'
import { useStore } from '../store'

export function ContextStrip() {
  const screenshot = useStore((s) => s.screenshot)
  const showPreview = useStore((s) => s.settings.showScreenshotPreview)

  if (!screenshot || !showPreview) return null

  const src = `data:image/png;base64,${screenshot}`

  return (
    <div className="hdaya-context-strip">
      <span className="label">Context:</span>
      <div className="hdaya-thumb" title="Current screen capture">
        <img src={src} alt="Screen capture" />
      </div>
    </div>
  )
}
