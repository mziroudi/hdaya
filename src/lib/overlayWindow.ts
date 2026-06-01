import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'

/** Ensures the Tauri overlay is visible — it starts hidden in `tauri.conf.json` until summoned. */
export async function revealOverlayWindow(): Promise<void> {
  if (!isTauri()) return
  try {
    const w = getCurrentWebviewWindow()
    await w.show()
    await w.setFocus()
  } catch {
    // noop (e.g. running in plain browser / tests)
  }
}
