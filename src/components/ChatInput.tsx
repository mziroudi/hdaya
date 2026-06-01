import { useState, useRef, useEffect } from 'react'
import { Icon } from './Icon'
import { useStore } from '../store'

export function ChatInput() {
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const sendMessage = useStore((s) => s.sendMessage)
  const isStreaming = useStore((s) => s.isStreaming)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = () => {
    const trimmed = text.trim()
    if (!trimmed || isStreaming) return
    sendMessage(trimmed)
    setText('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="hdaya-input-bar">
      <Icon name="screen_search_desktop" />
      <textarea
        ref={inputRef}
        placeholder={isStreaming ? 'Waiting for response…' : 'Ask Hdaya about your screen…'}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isStreaming}
        rows={1}
      />
      <span className="hdaya-kbd">⌘↵</span>
      <button
        type="button"
        className="hdaya-send-btn"
        onClick={handleSubmit}
        disabled={!text.trim() || isStreaming}
        aria-label="Send"
      >
        <Icon name="send" filled size={16} />
      </button>
    </div>
  )
}
