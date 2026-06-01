import { isTauri } from '@tauri-apps/api/core'
import { fetch as tauriFetch } from '@tauri-apps/plugin-http'

type HttpFetchInit = Parameters<typeof tauriFetch>[1]

/** Native Rust HTTP inside Tauri (bypasses WebView CORS). Falls back to `fetch` in plain Vite/browser. */
export function httpFetch(
  input: RequestInfo | URL,
  init?: RequestInit & HttpFetchInit,
): Promise<Response> {
  if (!isTauri()) {
    return globalThis.fetch(input, init as RequestInit)
  }
  return tauriFetch(input as Request | URL | string, init)
}
