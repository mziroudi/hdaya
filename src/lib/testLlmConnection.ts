import type { LLMConfig } from '@/types'
import { httpFetch } from './httpFetch'
import { openAiCompatContext } from './openaiCompat'

export type LlmTestResult = { ok: true; message: string } | { ok: false; message: string }

function fail(message: string): LlmTestResult {
  return { ok: false, message }
}

function ok(message: string): LlmTestResult {
  return { ok: true, message }
}

async function readApiError(res: Response): Promise<string> {
  const text = await res.text()
  try {
    const json = JSON.parse(text) as { error?: { message?: string }; message?: string }
    return json.error?.message ?? json.message ?? text.slice(0, 280)
  } catch {
    return text.slice(0, 280) || `HTTP ${res.status}`
  }
}

/** Lightweight connectivity check for the configured LLM provider. */
export async function testLlmConnection(config: LLMConfig): Promise<LlmTestResult> {
  const model = config.model?.trim()
  if (!model && config.provider !== 'ollama') {
    return fail('Enter a model name first.')
  }

  try {
    switch (config.provider) {
      case 'anthropic':
        return await testAnthropic(config)
      case 'openai':
      case 'openrouter':
      case 'nim':
        return await testOpenAiCompat(config)
      case 'gemini':
        return await testGemini(config)
      case 'ollama':
        return await testOllama(config)
      default:
        return fail('Unknown provider.')
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    if (/fetch|network|dns|connection|timed out/i.test(msg)) {
      return fail(`Network error — check your connection. (${msg})`)
    }
    return fail(msg)
  }
}

async function testAnthropic(config: LLMConfig): Promise<LlmTestResult> {
  if (!config.apiKey?.trim()) return fail('API key is required.')

  const res = await httpFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey.trim(),
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model || 'claude-sonnet-4-20250514',
      max_tokens: 8,
      messages: [{ role: 'user', content: 'Reply with exactly: ok' }],
    }),
  })

  if (!res.ok) return fail(await readApiError(res))
  return ok('Anthropic API key is valid.')
}

async function testOpenAiCompat(config: LLMConfig): Promise<LlmTestResult> {
  if (!config.apiKey?.trim()) return fail('API key is required.')

  const { baseUrl, apiLabel, defaultModel, headers } = openAiCompatContext(config)

  const res = await httpFetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey.trim()}`,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({
      model: config.model || defaultModel,
      max_tokens: 5,
      stream: false,
      messages: [{ role: 'user', content: 'Reply with exactly: ok' }],
    }),
  })

  if (!res.ok) return fail(await readApiError(res))
  return ok(`${apiLabel} connection succeeded.`)
}

async function testGemini(config: LLMConfig): Promise<LlmTestResult> {
  if (!config.apiKey?.trim()) return fail('API key is required.')

  const model = config.model || 'gemini-2.0-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(config.apiKey.trim())}`

  const res = await httpFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Reply with exactly: ok' }] }],
    }),
  })

  if (!res.ok) return fail(await readApiError(res))
  return ok('Google Gemini API key is valid.')
}

async function testOllama(config: LLMConfig): Promise<LlmTestResult> {
  const baseUrl = (config.baseUrl || 'http://localhost:11434').replace(/\/$/, '')
  const res = await httpFetch(`${baseUrl}/api/tags`, { method: 'GET' })

  if (!res.ok) {
    return fail(
      `Cannot reach Ollama at ${baseUrl}. Start Ollama and ensure the model "${config.model || 'llava'}" is pulled.`,
    )
  }

  try {
    const data = (await res.json()) as { models?: { name: string }[] }
    const names = data.models?.map((m) => m.name) ?? []
    const wanted = (config.model || 'llava').split(':')[0]
    const hasModel = names.some((n) => n === config.model || n.startsWith(`${wanted}:`))
    if (names.length && !hasModel) {
      return fail(`Ollama is running but model "${config.model || 'llava'}" was not found. Try: ollama pull ${wanted}`)
    }
  } catch {
    // tags parsed poorly but server responded
  }

  return ok('Ollama is reachable.')
}
