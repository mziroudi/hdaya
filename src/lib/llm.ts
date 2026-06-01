import type { LLMConfig } from '../types'
import { httpFetch } from './httpFetch'
import { openAiCompatContext } from './openaiCompat'
import { NIM_OPENAI_COMPATIBLE_BASE } from './nim'

interface StreamParams {
  config: LLMConfig
  systemPrompt: string
  userMessage: string
  screenshotBase64?: string
  onChunk: (text: string) => void
  onDone: () => void
}

export async function streamLLMResponse(params: StreamParams): Promise<void> {
  const { config } = params
  switch (config.provider) {
    case 'anthropic':
      return streamAnthropic(params)
    case 'openai':
      return streamOpenAI(params)
    case 'openrouter':
      return streamOpenAI(params)
    case 'gemini':
      return streamGemini(params)
    case 'ollama':
      return streamOllama(params)
    case 'nim':
      return streamOpenAI({
        ...params,
        config: {
          ...params.config,
          baseUrl: params.config.baseUrl ?? NIM_OPENAI_COMPATIBLE_BASE,
        },
      })
  }
}

async function streamAnthropic({
  config,
  systemPrompt,
  userMessage,
  screenshotBase64,
  onChunk,
  onDone,
}: StreamParams) {
  const content: Array<Record<string, unknown>> = []
  if (screenshotBase64) {
    content.push({
      type: 'image',
      source: { type: 'base64', media_type: 'image/png', data: screenshotBase64 },
    })
  }
  content.push({ type: 'text', text: userMessage })

  const res = await httpFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model || 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      stream: true,
      system: systemPrompt,
      messages: [{ role: 'user', content }],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Anthropic API error: ${res.status} - ${err}`)
  }

  try {
    await parseSSEStream(res, (data) => {
      const json = JSON.parse(data)
      if (json.type === 'content_block_delta' && json.delta?.text) {
        onChunk(json.delta.text)
      }
    })
  } finally {
    onDone()
  }
}

async function streamOpenAI({
  config,
  systemPrompt,
  userMessage,
  screenshotBase64,
  onChunk,
  onDone,
}: StreamParams) {
  const userContent: Array<Record<string, unknown>> = []
  if (screenshotBase64) {
    userContent.push({
      type: 'image_url',
      image_url: { url: `data:image/png;base64,${screenshotBase64}` },
    })
  }
  userContent.push({ type: 'text', text: userMessage })

  const { baseUrl, apiLabel, defaultModel, headers: compatHeaders } = openAiCompatContext(config)

  const res = await httpFetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      ...compatHeaders,
    },
    body: JSON.stringify({
      model: config.model || defaultModel,
      stream: true,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`${apiLabel} API error: ${res.status} - ${err}`)
  }

  try {
    await parseSSEStream(res, (data) => {
      if (data === '[DONE]') return
      const json = JSON.parse(data)
      const delta = json.choices?.[0]?.delta?.content
      if (delta) onChunk(delta)
    })
  } finally {
    onDone()
  }
}

async function streamGemini({
  config,
  systemPrompt,
  userMessage,
  screenshotBase64,
  onChunk,
  onDone,
}: StreamParams) {
  const parts: Array<Record<string, unknown>> = []
  if (screenshotBase64) {
    parts.push({
      inline_data: { mime_type: 'image/png', data: screenshotBase64 },
    })
  }
  parts.push({ text: userMessage })

  const model = config.model || 'gemini-2.0-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${config.apiKey}`

  const res = await httpFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ parts }],
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini API error: ${res.status} - ${err}`)
  }

  try {
    await parseSSEStream(res, (data) => {
      const json = JSON.parse(data)
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text
      if (text) onChunk(text)
    })
  } finally {
    onDone()
  }
}

async function streamOllama({
  config,
  systemPrompt,
  userMessage,
  screenshotBase64,
  onChunk,
  onDone,
}: StreamParams) {
  const baseUrl = config.baseUrl || 'http://localhost:11434'
  const messages: Array<Record<string, unknown>> = [
    { role: 'system', content: systemPrompt },
  ]

  const userMsg: Record<string, unknown> = { role: 'user', content: userMessage }
  if (screenshotBase64) {
    userMsg.images = [screenshotBase64]
  }
  messages.push(userMsg)

  const res = await httpFetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model || 'llava',
      stream: true,
      messages,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Ollama API error: ${res.status} - ${err}`)
  }

  try {
    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (!line.trim()) continue
        try {
          const json = JSON.parse(line)
          if (json.message?.content) onChunk(json.message.content)
        } catch {
          // skip malformed lines
        }
      }
    }
  } finally {
    onDone()
  }
}

async function parseSSEStream(
  response: Response,
  onEvent: (data: string) => void,
) {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6).trim()
        if (data) {
          try {
            onEvent(data)
          } catch {
            // skip parse errors
          }
        }
      }
    }
  }
}
