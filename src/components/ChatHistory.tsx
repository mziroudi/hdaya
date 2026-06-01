import { useEffect, useRef } from 'react'
import { Icon } from './Icon'
import { useStore } from '../store'
import { ChatMessage } from './ChatMessage'

export function ChatHistory() {
  const messages = useStore((s) => s.messages)
  const error = useStore((s) => s.error)
  const isStreaming = useStore((s) => s.isStreaming)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isStreaming])

  return (
    <div className="hdaya-scroll" ref={scrollRef}>
      <div className="chat-history">
        {messages.length === 0 && !error && !isStreaming && (
          <div className="empty-state">
            <Icon name="screen_search_desktop" size={28} />
            <div>
              <h3>Ask about your screen</h3>
              <p>Summon with Ctrl+Space. Hdaya sees what you&apos;re working on.</p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}

        {isStreaming &&
          messages[messages.length - 1]?.role === 'assistant' &&
          !messages[messages.length - 1]?.content && (
            <div className="typing-indicator" aria-live="polite">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          )}

        {error && <div className="error-bubble">{error}</div>}
      </div>
    </div>
  )
}
