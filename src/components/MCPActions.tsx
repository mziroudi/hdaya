import { useState } from 'react'
import { Icon } from './Icon'
import type { MCPAction } from '../types'
import { executeMCPAction } from '../lib/mcp'
import { useStore } from '../store'

interface Props {
  actions: MCPAction[]
  messageId: string
}

export function MCPActions({ actions, messageId }: Props) {
  const settings = useStore((s) => s.settings)
  const [statuses, setStatuses] = useState<Record<string, MCPAction['status']>>({})
  const [results, setResults] = useState<Record<string, string>>({})

  if (!actions.length) return null

  const handleAction = async (action: MCPAction) => {
    setStatuses((s) => ({ ...s, [action.id]: 'running' }))
    setResults((s) => {
      const next = { ...s }
      delete next[action.id]
      return next
    })
    try {
      const result = await executeMCPAction(action, settings.mcpServers)
      setStatuses((s) => ({ ...s, [action.id]: 'success' }))
      setResults((s) => ({ ...s, [action.id]: result }))
    } catch (err) {
      setStatuses((s) => ({ ...s, [action.id]: 'error' }))
      setResults((s) => ({
        ...s,
        [action.id]: err instanceof Error ? err.message : 'Action failed',
      }))
    }
  }

  return (
    <div className="mcp-actions" data-message-id={messageId}>
      <span className="mcp-actions-label">Suggested actions</span>
      <div className="mcp-actions-row">
        {actions.map((action) => {
          const status = statuses[action.id] || 'idle'
          return (
            <button
              key={action.id}
              type="button"
              className={`mcp-action-btn ${status}`}
              onClick={() => void handleAction(action)}
              disabled={status === 'running'}
              title={`${action.toolName} on ${action.serverName}`}
            >
              {status === 'running' && <Icon name="progress_activity" size={14} />}
              {status === 'success' && <Icon name="check" size={14} />}
              {status === 'error' && <Icon name="close" size={14} />}
              {status === 'idle' && <Icon name="bolt" size={14} />}
              {action.label}
            </button>
          )
        })}
      </div>
      {actions.map((action) =>
        results[action.id] ? (
          <pre key={`${action.id}-result`} className="mcp-action-result">
            {results[action.id]}
          </pre>
        ) : null,
      )}
    </div>
  )
}
