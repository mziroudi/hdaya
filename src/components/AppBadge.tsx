import { useStore } from '../store'

export function AppBadge() {
  const detectedApp = useStore((s) => s.detectedApp)

  return (
    <div className="app-badge">
      <span className="brand-mark" aria-hidden>
        H
      </span>
      <span className="badge-copy">
        <span className="brand-name">Hdaya</span>
        <span className="app-name">{detectedApp || 'screen context'}</span>
      </span>
    </div>
  )
}
