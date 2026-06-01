import { findPluginForApp } from './plugins'
import { buildMcpToolsPrompt } from './mcp'
import type { MCPServerConfig } from '../types'

const VISION_OUTPUT_RULES = `Never output coordinate tags, grounding markup, or spatial tokens (for example <point>, <box>, or [(x,y)] lists). Describe what you see in plain language only.`

const DEFAULT_PROMPT = `You are Hdaya — an AI assistant that can see the user's screen and help them with whatever they're working on.
You have been given a screenshot of what they're currently looking at.
Give precise, actionable answers. Be brief. Never suggest they leave their app to find help.
${VISION_OUTPUT_RULES}`

export function getSystemPrompt(appName: string, mcpServers: MCPServerConfig[] = []): string {
  const plugin = findPluginForApp(appName)
  const base = plugin?.systemPrompt ?? DEFAULT_PROMPT
  const mcpSection = buildMcpToolsPrompt(mcpServers)
  return mcpSection ? `${base}\n\n${mcpSection}` : base
}
