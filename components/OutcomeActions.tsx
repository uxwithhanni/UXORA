import React, { useState } from 'react'

interface Props {
  content?: string
  onRepeat?: () => void
}

export default function OutcomeActions({ content, onRepeat }: Props) {
  const [thumbState, setThumbState] = useState<'up' | 'down' | null>(null)
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    if (content) navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex items-center gap-1 mt-3 pt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
      {/* Copy */}
      <IconBtn
        title={copied ? 'Copied!' : 'Copy'}
        active={copied}
        onClick={handleCopy}
      >
        {copied
          ? <CheckIcon />
          : <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.8"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" strokeWidth="1.8"/></svg>
        }
      </IconBtn>

      {/* Thumbs up */}
      <IconBtn
        title="Helpful"
        active={thumbState === 'up'}
        onClick={() => setThumbState(s => s === 'up' ? null : 'up')}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill={thumbState === 'up' ? 'currentColor' : 'none'}>
          <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </IconBtn>

      {/* Thumbs down */}
      <IconBtn
        title="Not helpful"
        active={thumbState === 'down'}
        onClick={() => setThumbState(s => s === 'down' ? null : 'down')}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill={thumbState === 'down' ? 'currentColor' : 'none'}>
          <path d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10zM17 2h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </IconBtn>

      {/* Repeat */}
      {onRepeat && (
        <IconBtn title="Regenerate" onClick={onRepeat}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path d="M23 4v6h-6M1 20v-6h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </IconBtn>
      )}
    </div>
  )
}

function IconBtn({ children, title, active, onClick }: {
  children: React.ReactNode
  title: string
  active?: boolean
  onClick: () => void
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors"
      style={{
        color: active ? 'var(--color-accent)' : '#5a5f78',
        background: active ? 'rgba(108,99,255,0.12)' : 'transparent',
      }}
      onMouseEnter={e => {
        if (!active) (e.currentTarget as HTMLButtonElement).style.color = '#a0a6bc'
        ;(e.currentTarget as HTMLButtonElement).style.background = active ? 'rgba(108,99,255,0.12)' : 'rgba(255,255,255,0.04)'
      }}
      onMouseLeave={e => {
        ;(e.currentTarget as HTMLButtonElement).style.color = active ? 'var(--color-accent)' : '#5a5f78'
        ;(e.currentTarget as HTMLButtonElement).style.background = active ? 'rgba(108,99,255,0.12)' : 'transparent'
      }}
    >
      {children}
    </button>
  )
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
