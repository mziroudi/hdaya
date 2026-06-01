import type { LLMConfig } from '../types'
import {
  NIM_DEFAULT_MULTIMODAL_MODEL,
  NIM_OPENAI_COMPATIBLE_BASE,
} from './nim'
import {
  OPENROUTER_API_BASE,
  OPENROUTER_DEFAULT_MODEL,
  openRouterFetchHeaders,
} from './openrouter'

export interface OpenAiCompatContext {
  baseUrl: string
  apiLabel: string
  defaultModel: string
  headers: Record<string, string>
}

/** Base URL, labels, defaults, and extra headers for OpenAI-style `/v1/chat/completions` backends. */
export function openAiCompatContext(config: LLMConfig): OpenAiCompatContext {
  switch (config.provider) {
    case 'nim':
      return {
        baseUrl: config.baseUrl ?? NIM_OPENAI_COMPATIBLE_BASE,
        apiLabel: 'NVIDIA NIM',
        defaultModel: NIM_DEFAULT_MULTIMODAL_MODEL,
        headers: {},
      }
    case 'openrouter':
      return {
        baseUrl: config.baseUrl ?? OPENROUTER_API_BASE,
        apiLabel: 'OpenRouter',
        defaultModel: OPENROUTER_DEFAULT_MODEL,
        headers: openRouterFetchHeaders(),
      }
    default:
      return {
        baseUrl: config.baseUrl ?? 'https://api.openai.com/v1',
        apiLabel: 'OpenAI',
        defaultModel: 'gpt-4o',
        headers: {},
      }
  }
}
