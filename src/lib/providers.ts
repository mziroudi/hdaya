import type { LLMProvider } from '@/types'
import { NIM_DEFAULT_MULTIMODAL_MODEL } from '@/lib/nim'
import { OPENROUTER_DEFAULT_MODEL } from '@/lib/openrouter'

export type ProviderOption = {
  id: LLMProvider
  label: string
  modelLabel: string
  defaultModel: string
  icon: string
}

export const PROVIDER_OPTIONS: ProviderOption[] = [
  {
    id: 'anthropic',
    label: 'Anthropic',
    modelLabel: 'CLAUDE SONNET',
    defaultModel: 'claude-sonnet-4-20250514',
    icon: 'psychology',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    modelLabel: 'GPT-4O',
    defaultModel: 'gpt-4o',
    icon: 'model_training',
  },
  {
    id: 'gemini',
    label: 'Google',
    modelLabel: 'GEMINI FLASH',
    defaultModel: 'gemini-2.0-flash',
    icon: 'hub',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    modelLabel: 'OPENROUTER',
    defaultModel: OPENROUTER_DEFAULT_MODEL,
    icon: 'route',
  },
  {
    id: 'nim',
    label: 'NVIDIA NIM',
    modelLabel: 'NIM VISION',
    defaultModel: NIM_DEFAULT_MULTIMODAL_MODEL,
    icon: 'memory',
  },
  {
    id: 'ollama',
    label: 'Local (Ollama)',
    modelLabel: 'LLAVA',
    defaultModel: 'llava',
    icon: 'terminal',
  },
]

export function providerLabel(id: LLMProvider): string {
  return PROVIDER_OPTIONS.find((p) => p.id === id)?.label ?? id
}

export function formatModelName(model: string): string {
  if (!model) return 'No model'
  return model
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
