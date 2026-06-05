import React, { useState } from 'react'
import type { CompetitorLink } from '../types/project'

interface Props {
  intro: string
  competitors: CompetitorLink[]
  disclaimer?: string
}

export default function CompetitorLinks({ intro, competitors, disclaimer }: Props) {
  const [copied, setCopied] = useState<string | null>(null)

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(url)
      setTimeout(() => setCopied(null), 1800)
    } catch {
      // fallback: browser right-click copy works natively on <a> tags
    }
  }

  return (
    <div className="mt-3 mb-4">
      <p className="text-sm mb-3" style={{ color: '#a0a6bc' }}>{intro}</p>
      <div className="flex flex-col gap-2">
        {competitors.map((c) => (
          <div
            key={c.url}
            className="flex items-start gap-3 rounded-xl px-4 py-3"
            style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}
          >
            {/* Favicon */}
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 text-xs font-bold"
              style={{ background: 'rgba(108,99,255,0.15)', color: 'var(--color-accent)' }}
            >
              {c.name.charAt(0).toUpperCase()}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold hover:underline"
                  style={{ color: 'var(--color-accent)' }}
                >
                  {c.name}
                </a>
                <span
                  className="text-xs px-1.5 py-0.5 rounded"
                  style={{ background: 'rgba(108,99,255,0.1)', color: '#8b82ff' }}
                >
                  {(() => { try { return new URL(c.url).hostname.replace('www.', '') } catch { return c.url } })()}
                </span>
              </div>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: '#8b91a8' }}>
                {c.description}
              </p>
            </div>

            {/* Copy link button */}
            <button
              onClick={() => copyLink(c.url)}
              title="Copy link"
              className="flex-shrink-0 p-1.5 rounded-lg transition-colors"
              style={{
                background: copied === c.url ? 'rgba(52,211,153,0.15)' : 'transparent',
                color: copied === c.url ? '#34d399' : '#5a5f78',
              }}
              onMouseEnter={e => { if (copied !== c.url) (e.currentTarget as HTMLElement).style.background = 'rgba(108,99,255,0.1)' }}
              onMouseLeave={e => { if (copied !== c.url) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              {copied === c.url ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>
        ))}
      </div>
      {disclaimer && (
        <p className="text-xs mt-3" style={{ color: '#5a5f78' }}>
          💡 {disclaimer}
        </p>
      )}
    </div>
  )
}
