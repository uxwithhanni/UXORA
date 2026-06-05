import React from 'react'

interface Artifact {
  label: string
  filename: string
  onDownload: () => void
}

interface Action {
  label: string
  onClick: () => void
  primary?: boolean
}

interface Props {
  phaseEmoji: string
  phaseLabel: string
  description: string
  actions: Action[]
  artifacts?: Artifact[]
  artifactsTitle?: string
}

export default function PhaseSummaryView({ phaseEmoji, phaseLabel, description, actions, artifacts, artifactsTitle }: Props) {
  return (
    <div className="max-w-2xl mx-auto w-full py-10 px-8">
      {/* Success banner */}
      <div
        className="rounded-2xl p-7 mb-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}
        >
          ✅
        </div>
        <h2 className="text-xl font-bold mb-3" style={{ color: '#e8eaf0' }}>
          {phaseEmoji} {phaseLabel} complete
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: '#a0a6bc' }}>
          {description}
        </p>
      </div>

      {/* CTA buttons */}
      <div className="flex gap-3 mb-8 flex-wrap">
        {actions.map(a => (
          <button
            key={a.label}
            onClick={a.onClick}
            className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
            style={
              a.primary
                ? { background: 'var(--color-accent)', color: '#fff', minWidth: 160 }
                : { background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', color: '#c0c4d6', minWidth: 160 }
            }
            onMouseEnter={e => {
              if (a.primary) (e.currentTarget as HTMLButtonElement).style.background = 'var(--color-accent-hover)'
              else (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-accent)'
            }}
            onMouseLeave={e => {
              if (a.primary) (e.currentTarget as HTMLButtonElement).style.background = 'var(--color-accent)'
              else (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'
            }}
          >
            {a.label}
          </button>
        ))}
      </div>

      {/* Artifacts */}
      {artifacts && artifacts.length > 0 && (
        <div
          className="rounded-2xl p-6"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <h3 className="text-sm font-bold mb-1" style={{ color: '#e8eaf0' }}>
            📎 {artifactsTitle ?? 'Created in this phase'}
          </h3>
          <p className="text-xs mb-4" style={{ color: '#8b91a8' }}>
            Documents generated during this phase:
          </p>
          <div className="flex flex-col gap-2">
            {artifacts.map(art => (
              <button
                key={art.filename}
                onClick={art.onDownload}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors w-full"
                style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
              >
                <span className="text-xl">📄</span>
                <div className="text-left">
                  <p className="font-medium" style={{ color: '#e8eaf0' }}>{art.filename}</p>
                  <p className="text-xs" style={{ color: '#8b91a8' }}>{art.label}</p>
                </div>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="ml-auto flex-shrink-0">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
