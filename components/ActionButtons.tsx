import React from 'react'

interface Props {
  actions: string[]
  learnMoreActions?: string[]
  deeperActions?: string[]
  onAction: (action: string) => void
}

const TERTIARY_ACTIONS = new Set(['Complete Phase', 'Complete Phase →', 'Generate generic questionnaire'])

function ChipButton({ label, onAction }: { label: string; onAction: (a: string) => void }) {
  return (
    <button
      onClick={() => onAction(label)}
      className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors border"
      style={{
        background: 'transparent',
        borderColor: 'var(--color-border)',
        color: '#8b91a8',
      }}
      onMouseEnter={e => {
        ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(108,99,255,0.5)'
        ;(e.currentTarget as HTMLButtonElement).style.color = '#c4c0ff'
        ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(108,99,255,0.07)'
      }}
      onMouseLeave={e => {
        ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'
        ;(e.currentTarget as HTMLButtonElement).style.color = '#8b91a8'
        ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
      }}
    >
      {label}
    </button>
  )
}

export default function ActionButtons({ actions, learnMoreActions, deeperActions, onAction }: Props) {
  if (!actions.length && !learnMoreActions?.length && !deeperActions?.length) return null

  const primary = actions.filter(a => !TERTIARY_ACTIONS.has(a))
  const tertiary = actions.filter(a => TERTIARY_ACTIONS.has(a))
  const hasLearnMore = learnMoreActions && learnMoreActions.length > 0
  const hasDeeper = deeperActions && deeperActions.length > 0
  const hasContinue = primary.length > 0
  const hasAnyLabel = hasLearnMore || hasDeeper

  return (
    <div className="mt-4 space-y-4">
      {hasLearnMore && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#5a5f78' }}>
            Learn more
          </p>
          <div className="flex flex-wrap gap-2">
            {learnMoreActions!.map(action => (
              <ChipButton key={action} label={action} onAction={onAction} />
            ))}
          </div>
        </div>
      )}

      {hasDeeper && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#5a5f78' }}>
            Go deeper
          </p>
          <div className="flex flex-wrap gap-2">
            {deeperActions!.map(action => (
              <ChipButton key={action} label={action} onAction={onAction} />
            ))}
          </div>
        </div>
      )}

      {hasContinue && (
        <div>
          {hasAnyLabel && (
            <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#5a5f78' }}>
              Continue
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {primary.map(action => (
              <ChipButton key={action} label={action} onAction={onAction} />
            ))}
          </div>
        </div>
      )}

      {tertiary.length > 0 && (
        <div className="flex justify-end">
          {tertiary.map(action => (
            <button
              key={action}
              onClick={() => onAction(action)}
              className="text-xs font-medium transition-colors px-2 py-1 rounded"
              style={{ color: '#5a5f78' }}
              onMouseEnter={e => (e.currentTarget.style.color = '#a0a6bc')}
              onMouseLeave={e => (e.currentTarget.style.color = '#5a5f78')}
            >
              {action} →
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
