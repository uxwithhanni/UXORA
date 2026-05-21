import React, { useRef, useState } from 'react'

interface Props {
  onSend: (text: string, files: File[]) => void
  placeholder?: string
  disabled?: boolean
}

export default function BottomInput({ onSend, placeholder = 'Ask UXORA anything or upload a document…', disabled }: Props) {
  const [text, setText] = useState('')
  const [dragging, setDragging] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  function handleSend() {
    if (!text.trim() && files.length === 0) return
    onSend(text.trim(), files)
    setText('')
    setFiles([])
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const dropped = Array.from(e.dataTransfer.files)
    setFiles(prev => [...prev, ...dropped])
  }

  return (
    <div className="border-t border-border bg-surface px-6 py-3 shrink-0">
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex items-end gap-3 border rounded-xl px-4 py-3 transition-colors ${dragging ? 'border-accent bg-accent/5' : 'border-border bg-surface-2'}`}
      >
        <div className="flex-1">
          {files.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {files.map((f, i) => (
                <span key={i} className="text-xs bg-surface border border-border px-2 py-0.5 rounded flex items-center gap-1">
                  📎 {f.name}
                  <button onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} className="text-muted hover:text-red-400 ml-1">×</button>
                </span>
              ))}
            </div>
          )}
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="w-full bg-transparent resize-none outline-none text-sm text-text placeholder-muted"
            style={{ maxHeight: '120px', overflowY: 'auto' }}
            onInput={e => {
              const t = e.target as HTMLTextAreaElement
              t.style.height = 'auto'
              t.style.height = Math.min(t.scrollHeight, 120) + 'px'
            }}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => fileRef.current?.click()}
            className="text-muted hover:text-accent transition-colors text-lg"
            title="Upload file"
          >
            📎
          </button>
          <input ref={fileRef} type="file" multiple className="hidden" onChange={e => setFiles(prev => [...prev, ...Array.from(e.target.files || [])])} />
          <button
            onClick={handleSend}
            disabled={disabled || (!text.trim() && files.length === 0)}
            className="px-4 py-1.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg disabled:opacity-40 transition-colors"
          >
            Send
          </button>
        </div>
      </div>
      <p className="text-xs text-muted text-center mt-2">UXORA is an AI and can make mistakes.</p>
    </div>
  )
}
