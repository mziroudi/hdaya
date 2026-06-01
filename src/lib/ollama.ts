import { httpFetch } from './httpFetch'

export interface OllamaModel {
  name: string
  size: number
  details: {
    family: string
    parameter_size: string
  }
}

export async function detectOllama(baseUrl = 'http://localhost:11434'): Promise<boolean> {
  try {
    const res = await httpFetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(2000) })
    return res.ok
  } catch {
    return false
  }
}

export async function listOllamaModels(baseUrl = 'http://localhost:11434'): Promise<OllamaModel[]> {
  try {
    const res = await httpFetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return []
    const data = await res.json()
    return data.models || []
  } catch {
    return []
  }
}
