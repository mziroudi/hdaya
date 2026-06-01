const PRE_ANALYSIS_WAIT_MS = 1200

/** Use cached vision text; wait briefly for in-flight analysis, never block the chat for long. */
export async function resolveScreenContext(
  promise: Promise<string> | null,
  cached: string | null,
): Promise<string> {
  if (cached?.trim()) return cached.trim()
  if (!promise) return ''

  try {
    return await Promise.race([
      promise.then((s) => s?.trim() ?? ''),
      new Promise<string>((resolve) => {
        setTimeout(() => resolve(''), PRE_ANALYSIS_WAIT_MS)
      }),
    ])
  } catch {
    return ''
  }
}
