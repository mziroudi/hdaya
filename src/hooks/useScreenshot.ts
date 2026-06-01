import { useEffect } from 'react'
import { listen } from '@tauri-apps/api/event'
import { canUseLlm } from '../lib/canUseLlm'
import { useStore } from '../store'

export function useScreenshot() {
  const setScreenshot = useStore((s) => s.setScreenshot)
  const startVisionAnalysis = useStore((s) => s.startVisionAnalysis)
  const settings = useStore((s) => s.settings)

  useEffect(() => {
    const unlisten = listen<string>('screenshot-captured', (event) => {
      const base64Image = event.payload
      setScreenshot(base64Image)
      if (canUseLlm(settings)) {
        startVisionAnalysis(base64Image)
      }
    })
    return () => {
      unlisten.then((fn) => fn())
    }
  }, [setScreenshot, startVisionAnalysis, settings])
}
