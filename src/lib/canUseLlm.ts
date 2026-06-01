import type { Settings } from '../types'

export function canUseLlm(settings: Settings): boolean {
  if (settings.llm.provider === 'ollama') return true
  return Boolean(settings.llm.apiKey?.trim())
}
