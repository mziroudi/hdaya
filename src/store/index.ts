import { create } from 'zustand'
import type { ChatMessage, Settings } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import { canUseLlm } from '../lib/canUseLlm'
import { streamLLMResponse } from '../lib/llm'
import { getSystemPrompt } from '../lib/prompts'
import { parseMCPActionsFromResponse, stripMcpBlocksFromContent } from '../lib/mcp'
import { resolveScreenContext } from '../lib/screenContext'
import { sanitizeModelOutput } from '../lib/sanitizeModelOutput'
import { preAnalyzeScreen } from '../lib/vision'

interface HdayaState {
  isVisible: boolean
  showSettings: boolean
  settingsReady: boolean
  screenshot: string | null
  messages: ChatMessage[]
  isStreaming: boolean
  settings: Settings
  detectedApp: string
  preAnalysisPromise: Promise<string> | null
  preAnalysisResult: string | null
  error: string | null

  toggleOverlay: () => void
  setVisible: (v: boolean) => void
  setShowSettings: (v: boolean) => void
  setSettingsReady: (v: boolean) => void
  setScreenshot: (s: string) => void
  setDetectedApp: (app: string) => void
  setSettings: (s: Settings) => void
  setError: (e: string | null) => void
  startVisionAnalysis: (base64: string) => void
  sendMessage: (text: string) => Promise<void>
  clearMessages: () => void
}

export const useStore = create<HdayaState>((set, get) => ({
  isVisible: false,
  showSettings: false,
  settingsReady: false,
  screenshot: null,
  messages: [],
  isStreaming: false,
  settings: DEFAULT_SETTINGS,
  detectedApp: 'Unknown',
  preAnalysisPromise: null,
  preAnalysisResult: null,
  error: null,

  toggleOverlay: () => set((s) => ({ isVisible: !s.isVisible })),
  setVisible: (v) => set({ isVisible: v }),
  setShowSettings: (v) => set({ showSettings: v }),
  setSettingsReady: (v) => set({ settingsReady: v }),
  setScreenshot: (s) => set({ screenshot: s }),
  setDetectedApp: (app) => set({ detectedApp: app }),
  setSettings: (s) => set({ settings: s }),
  setError: (e) => set({ error: e }),

  startVisionAnalysis: (base64: string) => {
    const { settings, detectedApp } = get()
    if (!canUseLlm(settings)) return

    const promise = preAnalyzeScreen(settings.llm, base64, detectedApp)
    promise.then((result) => set({ preAnalysisResult: result }))
    promise.catch(() => set({ preAnalysisResult: null }))
    set({ preAnalysisPromise: promise, preAnalysisResult: null })
  },

  sendMessage: async (text: string) => {
    const { settings, screenshot, detectedApp, preAnalysisPromise, preAnalysisResult } = get()

    if (!canUseLlm(settings)) {
      set({ error: 'Add your API key in Settings (not required for Ollama).' })
      return
    }

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: text,
      screenshot: screenshot ?? undefined,
      timestamp: Date.now(),
    }

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    }

    set((s) => ({
      messages: [...s.messages, userMsg, assistantMsg],
      isStreaming: true,
      error: null,
    }))

    const screenContext = await resolveScreenContext(preAnalysisPromise, preAnalysisResult)

    let systemPrompt = getSystemPrompt(detectedApp, settings.mcpServers)
    if (screenContext) {
      systemPrompt += `\n\nScreen context: ${screenContext}`
    }

    let pendingChunk = ''
    let flushRaf = 0

    const flushChunks = () => {
      flushRaf = 0
      if (!pendingChunk) return
      const chunk = pendingChunk
      pendingChunk = ''
      set((s) => {
        const msgs = [...s.messages]
        const last = msgs[msgs.length - 1]
        if (last?.role === 'assistant') {
          msgs[msgs.length - 1] = { ...last, content: last.content + chunk }
        }
        return { messages: msgs }
      })
    }

    const finishStreaming = (finalContent?: string) => {
      if (flushRaf) {
        cancelAnimationFrame(flushRaf)
        flushRaf = 0
      }
      pendingChunk = ''

      set((s) => {
        const msgs = [...s.messages]
        const last = msgs[msgs.length - 1]
        if (last?.role === 'assistant') {
          const raw = finalContent ?? last.content
          const cleaned = sanitizeModelOutput(raw)
          const display = stripMcpBlocksFromContent(cleaned) || cleaned
          const mcpActions = parseMCPActionsFromResponse(cleaned, s.settings.mcpServers)
          msgs[msgs.length - 1] = {
            ...last,
            content:
              display ||
              'No readable reply from the model. Check your model name in Settings or try gpt-4o / claude-sonnet.',
            mcpActions: mcpActions.length ? mcpActions : undefined,
          }
        }
        return { messages: msgs, isStreaming: false }
      })
    }

    try {
      await streamLLMResponse({
        config: settings.llm,
        systemPrompt,
        userMessage: text,
        screenshotBase64: screenshot ?? undefined,
        onChunk: (chunk) => {
          pendingChunk += chunk
          if (!flushRaf) {
            flushRaf = requestAnimationFrame(flushChunks)
          }
        },
        onDone: () => finishStreaming(),
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'LLM request failed'
      set((s) => {
        const msgs = [...s.messages]
        const last = msgs[msgs.length - 1]
        if (last?.role === 'assistant' && !last.content.trim()) {
          msgs.pop()
        }
        return {
          messages: msgs,
          isStreaming: false,
          error: message,
        }
      })
    }
  },

  clearMessages: () => set({ messages: [], preAnalysisResult: null }),
}))
