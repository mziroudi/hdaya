import { useEffect } from 'react'
import { listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { canUseLlm } from '../lib/canUseLlm'
import { useStore } from '../store'

export function useHotkey() {
  const setVisible = useStore((s) => s.setVisible)
  const setScreenshot = useStore((s) => s.setScreenshot)
  const setDetectedApp = useStore((s) => s.setDetectedApp)
  const startVisionAnalysis = useStore((s) => s.startVisionAnalysis)
  const settings = useStore((s) => s.settings)

  useEffect(() => {
    const unlisten = listen('hotkey-triggered', async () => {
      try {
        const [screenshot, appName] = await Promise.all([
          invoke<string>('take_screenshot'),
          invoke<string>('get_active_app'),
        ])

        setScreenshot(screenshot)
        setDetectedApp(appName)

        if (canUseLlm(settings)) {
          startVisionAnalysis(screenshot)
        }
      } catch (err) {
        console.error('Hotkey handler error:', err)
      }

      setVisible(true)
    })

    return () => {
      unlisten.then((fn) => fn())
    }
  }, [setVisible, setScreenshot, setDetectedApp, startVisionAnalysis, settings])
}
