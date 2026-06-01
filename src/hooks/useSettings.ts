import { useEffect } from 'react'
import { load } from '@tauri-apps/plugin-store'
import { revealOverlayWindow } from '../lib/overlayWindow'
import { useStore } from '../store'
import type { LLMProvider, Settings } from '../types'
import { DEFAULT_SETTINGS } from '../types'

const STORE_PATH = '.hdaya-settings.json'

function providerRequiresApiKey(p: LLMProvider): boolean {
  return p !== 'ollama'
}

let storeInstance: Awaited<ReturnType<typeof load>> | null = null

async function getStore() {
  if (!storeInstance) {
    storeInstance = await load(STORE_PATH)
  }
  return storeInstance
}

/** Deep-merge persisted settings with defaults so nested fields (e.g. llm.apiKey) are never dropped. */
export function mergeSettings(stored: Partial<Settings> | null | undefined): Settings {
  if (!stored) return DEFAULT_SETTINGS

  const hasStoredKey =
    Boolean(stored.llm?.apiKey?.trim()) || stored.llm?.provider === 'ollama'

  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    llm: { ...DEFAULT_SETTINGS.llm, ...stored.llm },
    theme: { ...DEFAULT_SETTINGS.theme, ...stored.theme },
    mcpServers: stored.mcpServers ?? DEFAULT_SETTINGS.mcpServers,
    onboardingComplete:
      stored.onboardingComplete ??
      (hasStoredKey && stored.llm?.provider !== undefined),
  }
}

export function useSettingsInit() {
  const setSettings = useStore((s) => s.setSettings)
  const setSettingsReady = useStore((s) => s.setSettingsReady)

  useEffect(() => {
    let cancelled = false

    loadSettings()
      .then(async (settings) => {
        if (cancelled) return
        setSettings(settings)
        setSettingsReady(true)

        if (!settings.onboardingComplete) {
          await revealOverlayWindow()
        }
      })
      .catch((err) => {
        console.error('Failed to initialize settings:', err)
        if (!cancelled) setSettingsReady(true)
      })

    return () => {
      cancelled = true
    }
  }, [setSettings, setSettingsReady])
}

export async function loadSettings(): Promise<Settings> {
  try {
    const store = await getStore()
    const val = await store.get<Partial<Settings>>('settings')
    return mergeSettings(val)
  } catch (err) {
    console.error('Failed to load settings:', err)
  }
  return DEFAULT_SETTINGS
}

export async function saveSettings(settings: Settings): Promise<void> {
  const store = await getStore()
  await store.set('settings', settings)
  await store.save()
}

/** Update in-memory state and persist to disk (use whenever settings should stick). */
export async function persistSettings(settings: Settings): Promise<void> {
  await saveSettings(settings)
  useStore.getState().setSettings(settings)
}

export function settingsNeedApiKey(settings: Settings): boolean {
  return providerRequiresApiKey(settings.llm.provider) && !settings.llm.apiKey?.trim()
}
