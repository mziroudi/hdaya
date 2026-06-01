export type LLMProvider =
  | 'anthropic'
  | 'openai'
  | 'openrouter'
  | 'gemini'
  | 'ollama'
  | 'nim'

export interface LLMConfig {
  provider: LLMProvider
  model: string
  apiKey: string
  baseUrl?: string
}

export interface Settings {
  llm: LLMConfig
  hotkey: string
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  screenshotOnSummon: boolean
  showScreenshotPreview: boolean
  onboardingComplete: boolean
  mcpServers: MCPServerConfig[]
  theme: {
    accentColor: string
    opacity: number
  }
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  screenshot?: string
  timestamp: number
  mcpActions?: MCPAction[]
}

export interface MCPServerConfig {
  name: string
  command: string
  args?: string[]
  enabled: boolean
}

export interface MCPAction {
  id: string
  /** Must match MCPServerConfig.name */
  serverName: string
  label: string
  toolName: string
  toolArgs: Record<string, unknown>
  status?: 'idle' | 'running' | 'success' | 'error'
  result?: string
}

export const DEFAULT_SETTINGS: Settings = {
  llm: {
    provider: 'openai',
    model: 'gpt-4o',
    apiKey: '',
  },
  hotkey: 'Ctrl+Space',
  position: 'bottom-right',
  screenshotOnSummon: true,
  showScreenshotPreview: true,
  onboardingComplete: false,
  mcpServers: [],
  theme: {
    accentColor: '#adc6ff',
    opacity: 0.85,
  },
}
