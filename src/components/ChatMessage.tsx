import { memo, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import { stripGroundingMarkup } from '@/lib/sanitizeModelOutput'
import { providerLabel } from '@/lib/providers'
import { Icon } from './Icon'
import { MCPActions } from './MCPActions'
import { useStore } from '../store'
import type { ChatMessage as ChatMessageType } from '../types'

interface Props {
  message: ChatMessageType
}

function ChatMessageInner({ message }: Props) {
  const provider = useStore((s) => s.settings.llm.provider)
  const isUser = message.role === 'user'
  const displayContent = isUser ? message.content : stripGroundingMarkup(message.content)

  const copyCode = useCallback((text: string) => {
    void navigator.clipboard.writeText(text)
  }, [])

  return (
    <div className={`message-block ${isUser ? 'user' : 'assistant'}`}>
      {isUser ? (
        <span className="role">You</span>
      ) : (
        <div className="role">
          <span>Hdaya AI</span>
          <span className="provider-tag">{providerLabel(provider)}</span>
        </div>
      )}
      <div className="body">
        {isUser ? (
          <p>{displayContent}</p>
        ) : (
          <ReactMarkdown
            components={{
              code: ({ children, className }) => {
                const isInline = !className
                const text = String(children).replace(/\n$/, '')
                if (isInline) {
                  return <code className="inline-code">{children}</code>
                }
                const lang = className?.replace('language-', '') || 'code'
                return (
                  <div className="code-block-wrap">
                    <div className="code-block-head">
                      <span>{lang}</span>
                      <button type="button" onClick={() => copyCode(text)} aria-label="Copy code">
                        <Icon name="content_copy" size={14} />
                      </button>
                    </div>
                    <pre className="code-block">
                      <code>{children}</code>
                    </pre>
                  </div>
                )
              },
            }}
          >
            {displayContent || '...'}
          </ReactMarkdown>
        )}
        {!isUser && message.mcpActions && message.mcpActions.length > 0 && (
          <MCPActions actions={message.mcpActions} messageId={message.id} />
        )}
      </div>
    </div>
  )
}

export const ChatMessage = memo(ChatMessageInner)
