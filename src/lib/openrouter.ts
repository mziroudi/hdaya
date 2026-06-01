/** OpenRouter OpenAI-compatible API */
export const OPENROUTER_API_BASE = 'https://openrouter.ai/api/v1'

/** Sensible default; override in settings (vendor/model slugs per OpenRouter). */
export const OPENROUTER_DEFAULT_MODEL = 'openai/gpt-4o-mini'

/** Optional headers OpenRouter uses for leaderboard attribution. */
export function openRouterFetchHeaders(): Record<string, string> {
  return {
    'HTTP-Referer': 'https://hdaya.app',
    'X-Title': 'Hdaya',
  }
}
