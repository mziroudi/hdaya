import { useState } from 'react'
import { Icon } from './Icon'
import { listMcpTools, getEnabledMcpServers } from '@/lib/mcp'
import { formatMcpArgsInput, parseMcpArgsInput } from '@/lib/mcpArgs'
import type { MCPServerConfig } from '../types'

type Props = {
  servers: MCPServerConfig[]
  onChange: (servers: MCPServerConfig[]) => void
}

function emptyServer(): MCPServerConfig {
  return {
    name: 'filesystem',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', '.'],
    enabled: true,
  }
}

export function MCPServersSection({ servers, onChange }: Props) {
  const [expanded, setExpanded] = useState<number | null>(servers.length ? 0 : null)
  const [toolList, setToolList] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState<number | null>(null)

  const update = (index: number, patch: Partial<MCPServerConfig>) => {
    const next = servers.map((s, i) => (i === index ? { ...s, ...patch } : s))
    onChange(next)
  }

  const addServer = () => {
    const next = [...servers, emptyServer()]
    onChange(next)
    setExpanded(next.length - 1)
  }

  const removeServer = (index: number) => {
    onChange(servers.filter((_, i) => i !== index))
    setExpanded(null)
  }

  const discoverTools = async (index: number) => {
    const server = servers[index]
    if (!server.command.trim()) return
    setLoading(index)
    setToolList((t) => ({ ...t, [index]: '' }))
    try {
      const tools = await listMcpTools(server)
      const lines =
        tools.length === 0
          ? 'No tools reported by this server.'
          : tools.map((t) => `• ${t.name}${t.description ? ` — ${t.description}` : ''}`).join('\n')
      setToolList((t) => ({ ...t, [index]: lines }))
    } catch (err) {
      setToolList((t) => ({
        ...t,
        [index]: err instanceof Error ? err.message : 'Could not list tools',
      }))
    } finally {
      setLoading(null)
    }
  }

  const enabledCount = getEnabledMcpServers(servers).length

  return (
    <section className="settings-section">
      <h2>MCP servers ({enabledCount} active)</h2>
      <p className="settings-hint">
        Connect Model Context Protocol servers so Hdaya can suggest runnable actions (files, shell, etc.).
        Run <code className="inline-code">npm install</code> in the project <code className="inline-code">sidecar/</code> folder once.
      </p>

      {servers.length === 0 && (
        <p className="settings-hint">No servers yet. Add one to enable actions.</p>
      )}

      {servers.map((server, index) => (
        <div key={index} className="mcp-server-card">
          <button
            type="button"
            className="mcp-server-card-head"
            onClick={() => setExpanded(expanded === index ? null : index)}
          >
            <span className="name">{server.name || 'Unnamed server'}</span>
            <span className={`badge ${server.enabled ? 'on' : 'off'}`}>
              {server.enabled ? 'enabled' : 'disabled'}
            </span>
            <Icon name={expanded === index ? 'expand_less' : 'expand_more'} size={18} />
          </button>

          {expanded === index && (
            <div className="mcp-server-card-body">
              <div className="onboarding-field">
                <label>Name (used in mcp blocks)</label>
                <input
                  className="setting-input"
                  value={server.name}
                  onChange={(e) => update(index, { name: e.target.value })}
                  placeholder="filesystem"
                />
              </div>
              <div className="onboarding-field">
                <label>Command</label>
                <input
                  className="setting-input"
                  value={server.command}
                  onChange={(e) => update(index, { command: e.target.value })}
                  placeholder="npx"
                />
              </div>
              <div className="onboarding-field">
                <label>Args (one per line)</label>
                <textarea
                  className="setting-input mcp-args-textarea"
                  rows={4}
                  value={formatMcpArgsInput(server.args)}
                  onChange={(e) =>
                    update(index, {
                      args: parseMcpArgsInput(e.target.value),
                    })
                  }
                  placeholder={`-y\n@modelcontextprotocol/server-filesystem\nD:\\AI\\hdaya`}
                />
                <span className="settings-hint" style={{ marginBottom: 0 }}>
                  Put each argument on its own line so Windows paths are not split at spaces.
                </span>
              </div>
              <div className="toggle-row">
                <span>Enabled</span>
                <label className="toggle">
                  <input
                    type="checkbox"
                    checked={server.enabled}
                    onChange={(e) => update(index, { enabled: e.target.checked })}
                  />
                  <span className="toggle-track" />
                </label>
              </div>
              <div className="mcp-server-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={loading === index}
                  onClick={() => void discoverTools(index)}
                >
                  {loading === index ? 'Listing…' : 'List tools'}
                </button>
                <button type="button" className="btn-text danger" onClick={() => removeServer(index)}>
                  Remove
                </button>
              </div>
              {toolList[index] && <pre className="mcp-tool-list">{toolList[index]}</pre>}
            </div>
          )}
        </div>
      ))}

      <button type="button" className="btn-secondary" style={{ width: '100%', marginTop: 8 }} onClick={addServer}>
        + Add MCP server
      </button>
    </section>
  )
}
