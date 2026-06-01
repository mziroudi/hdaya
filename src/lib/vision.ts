import type { LLMConfig } from '../types'
import { httpFetch } from './httpFetch'
import { openAiCompatContext } from './openaiCompat'
import { NIM_OPENAI_COMPATIBLE_BASE } from './nim'
import { sanitizeModelOutput } from './sanitizeModelOutput'

export async function preAnalyzeScreen(
  config: LLMConfig,
  screenshotBase64: string,
  appName: string,
): Promise<string> {
  const prompt = `Describe what the user is currently doing in ${appName}. What is selected? What mode are they in? What was the last thing they appear to have done? Keep it to 2 sentences. This context will be used to answer their next question. Do not output coordinate tags or grounding markup like <point> or [(x,y)].`

  try {
    const result = await callVisionOnce(config, screenshotBase64, prompt)
    return sanitizeModelOutput(result)
  } catch {
    return ''
  }
}

async function callVisionOnce(
  config: LLMConfig,
  screenshotBase64: string,
  prompt: string,
): Promise<string> {
  switch (config.provider) {
    case 'anthropic':
      return callAnthropicVision(config, screenshotBase64, prompt)
    case 'openai':
      return callOpenAIVision(config, screenshotBase64, prompt)
    case 'openrouter':
      return callOpenAIVision(config, screenshotBase64, prompt)
    case 'gemini':
      return callGeminiVision(config, screenshotBase64, prompt)
    case 'ollama':
      return callOllamaVision(config, screenshotBase64, prompt)
    case 'nim':
      return callOpenAIVision(
        {
          ...config,
          baseUrl: config.baseUrl ?? NIM_OPENAI_COMPATIBLE_BASE,
        },
        screenshotBase64,
        prompt,
      )
  }
}

async function callAnthropicVision(config: LLMConfig, img: string, prompt: string) {
  const res = await httpFetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model || 'claude-sonnet-4-20250514',
      max_tokens: 256,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/png', data: img } },
          { type: 'text', text: prompt },
        ],
      }],
    }),
  })
  const json = await res.json()
  return json.content?.[0]?.text || ''
}

async function callOpenAIVision(config: LLMConfig, img: string, prompt: string) {
  const { baseUrl, defaultModel, headers: compatHeaders } = openAiCompatContext(config)

  const res = await httpFetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      ...compatHeaders,
    },
    body: JSON.stringify({
      model: config.model || defaultModel,
      max_tokens: 256,
      messages: [{
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: `data:image/png;base64,${img}` } },
          { type: 'text', text: prompt },
        ],
      }],
    }),
  })
  const json = await res.json()
  return json.choices?.[0]?.message?.content || ''
}

async function callGeminiVision(config: LLMConfig, img: string, prompt: string) {
  const model = config.model || 'gemini-2.0-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${config.apiKey}`
  const res = await httpFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [
          { inline_data: { mime_type: 'image/png', data: img } },
          { text: prompt },
        ],
      }],
    }),
  })
  const json = await res.json()
  return json.candidates?.[0]?.content?.parts?.[0]?.text || ''
}

async function callOllamaVision(config: LLMConfig, img: string, prompt: string) {
  const baseUrl = config.baseUrl || 'http://localhost:11434'
  const res = await httpFetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: config.model || 'llava',
      stream: false,
      messages: [{
        role: 'user',
        content: prompt,
        images: [img],
      }],
    }),
  })
  const json = await res.json()
  return json.message?.content || ''
}
