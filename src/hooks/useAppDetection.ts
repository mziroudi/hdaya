import { useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { useStore } from '../store'

export function useAppDetection() {
  const setDetectedApp = useStore((s) => s.setDetectedApp)

  const detectApp = useCallback(async () => {
    try {
      const appName = await invoke<string>('get_active_app')
      setDetectedApp(appName)
      return appName
    } catch {
      return 'Unknown'
    }
  }, [setDetectedApp])

  return { detectApp }
}
