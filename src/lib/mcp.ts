import { invoke } from '@tauri-apps/api/core'
import type { MCPAction, MCPServerConfig } from '../types'
import { repairWindowsPathArgs } from './mcpArgs'

function parseSidecarJson<T>(raw: string, context: string): T {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new Error(
      `${context}: empty response. Check MCP command/args — use one argument per line for paths like D:\\folder.`,
    )
  }
  try {
    return JSON.parse(trimmed) as T
  } catch {
    throw new Error(`${context}: invalid JSON — ${trimmed.slice(0, 240)}`)
  }
}

function normalizeServerArgs(server: MCPServerConfig): string[] {
  return repairWindowsPathArgs(server.args ?? [])
}

export type McpToolInfo = {
  name: string
  description?: string
}

export function getEnabledMcpServers(servers: MCPServerConfig[]): MCPServerConfig[] {
  return servers.filter((s) => s.enabled && s.command.trim())
}

export function findMcpServer(
  servers: MCPServerConfig[],
  serverName: string,
): MCPServerConfig | undefined {
  return getEnabledMcpServers(servers).find(
    (s) => s.name.toLowerCase() === serverName.toLowerCase(),
  )
}

export async function listMcpTools(server: MCPServerConfig): Promise<McpToolInfo[]> {
  const raw = await invoke<string>('list_mcp_tools', {
    serverCommand: server.command,
    serverArgs: normalizeServerArgs(server),
  })
  const parsed = parseSidecarJson<{ tools?: McpToolInfo[]; error?: string }>(raw, 'List tools')
  if (parsed.error) throw new Error(parsed.error)
  return parsed.tools ?? []
}

export async function executeMCPAction(
  action: MCPAction,
  servers: MCPServerConfig[],
): Promise<string> {
  const server = findMcpServer(servers, action.serverName)
  if (!server) {
    throw new Error(`MCP server "${action.serverName}" is not configured or disabled.`)
  }

  const raw = await invoke<string>('execute_mcp_action', {
    serverCommand: server.command,
    serverArgs: normalizeServerArgs(server),
    toolName: action.toolName,
    toolArgs: JSON.stringify(action.toolArgs ?? {}),
  })

  try {
    const json = parseSidecarJson<{
      error?: string
      content?: { type: string; text?: string }[]
    }>(raw, 'Run action')
    if (json.error) throw new Error(json.error)
    if (Array.isArray(json.content)) {
      const text = json.content
        .filter((c) => c.type === 'text' && c.text)
        .map((c) => c.text)
        .join('\n')
      if (text) return text
    }
    return raw.length > 400 ? `${raw.slice(0, 400)}…` : raw
  } catch {
    return raw
  }
}

const MCP_BLOCK_RE = /```mcp\s*([\s\S]*?)```/gi

type RawMcpPayload = {
  server?: string
  serverName?: string
  tool?: string
  toolName?: string
  label?: string
  args?: Record<string, unknown>
  arguments?: Record<string, unknown>
}

function normalizePayload(item: RawMcpPayload, servers: MCPServerConfig[]): MCPAction | null {
  const serverName = (item.serverName ?? item.server)?.trim()
  const toolName = (item.toolName ?? item.tool)?.trim()
  if (!serverName || !toolName) return null
  if (!findMcpServer(servers, serverName)) return null

  const toolArgs = item.args ?? item.arguments ?? {}
  const label =
    item.label?.trim() ||
    `${toolName} (${serverName})`

  return {
    id: crypto.randomUUID(),
    serverName,
    label,
    toolName,
    toolArgs,
    status: 'idle',
  }
}

/** Parse ```mcp JSON blocks from an assistant message. */
export function parseMCPActionsFromResponse(
  response: string,
  servers: MCPServerConfig[],
): MCPAction[] {
  if (!getEnabledMcpServers(servers).length) return []

  const actions: MCPAction[] = []
  const seen = new Set<string>()

  for (const match of response.matchAll(MCP_BLOCK_RE)) {
    const body = match[1]?.trim()
    if (!body) continue

    try {
      const parsed = JSON.parse(body) as RawMcpPayload | RawMcpPayload[]
      const items = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of items) {
        const action = normalizePayload(item, servers)
        if (!action) continue
        const key = `${action.serverName}:${action.toolName}:${JSON.stringify(action.toolArgs)}`
        if (seen.has(key)) continue
        seen.add(key)
        actions.push(action)
      }
    } catch {
      // ignore invalid JSON blocks
    }
  }

  return actions
}

/** Remove MCP action blocks from displayed markdown. */
export function stripMcpBlocksFromContent(content: string): string {
  return content.replace(MCP_BLOCK_RE, '').trim()
}

export function buildMcpToolsPrompt(servers: MCPServerConfig[]): string {
  const enabled = getEnabledMcpServers(servers)
  if (!enabled.length) return ''

  const serverList = enabled.map((s) => `- "${s.name}": \`${s.command} ${(s.args ?? []).join(' ')}\``).join('\n')

  return `
## MCP tools (actions on the user's machine)
The user has these MCP servers configured:
${serverList}

When a concrete action would help (create a file, run a command, etc.), propose one or more actions using a fenced \`mcp\` code block with JSON (user must click Run to execute):

\`\`\`mcp
{"server":"SERVER_NAME","tool":"TOOL_NAME","label":"Short button label","args":{}}
\`\`\`

Rules:
- "server" must exactly match one configured server name: ${enabled.map((s) => `"${s.name}"`).join(', ')}.
- "tool" is the MCP tool name from that server.
- "args" is the tool's argument object.
- Only suggest actions you are confident about. Prefer safe, reversible operations.
- Still explain what you are doing in normal text outside the mcp block.
`.trim()
}
