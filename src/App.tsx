import { useEffect } from 'react'
import { listen } from '@tauri-apps/api/event'
import { Overlay } from './components/Overlay'
import { Onboarding } from './components/Onboarding'
import { useScreenshot } from './hooks/useScreenshot'
import { useHotkey } from './hooks/useHotkey'
import { useSettingsInit } from './hooks/useSettings'
import { useStore } from './store'

export default function App() {
  useScreenshot()
  useHotkey()
  useSettingsInit()

  const settingsReady = useStore((s) => s.settingsReady)
  const settings = useStore((s) => s.settings)
  const setVisible = useStore((s) => s.setVisible)
  const setShowSettings = useStore((s) => s.setShowSettings)

  useEffect(() => {
    const unlistenShow = listen('overlay-shown', () => {
      setVisible(true)
    })
    const unlistenSettings = listen('open-settings', () => {
      setVisible(true)
      setShowSettings(true)
    })
    return () => {
      unlistenShow.then((fn) => fn())
      unlistenSettings.then((fn) => fn())
    }
  }, [setVisible, setShowSettings])

  if (!settingsReady) {
    return null
  }

  if (!settings.onboardingComplete) {
    return <Onboarding />
  }

  return <Overlay />
}
