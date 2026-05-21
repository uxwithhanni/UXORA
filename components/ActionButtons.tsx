import React from 'react'

interface Props {
  actions: string[]
  onAction: (action: string) => void
}

export default function ActionButtons({ actions, onAction }: Props) {
  if (!actions.length) return null
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {actions.map(action => (
        <button
          key={action}
          onClick={() => onAction(action)}
          className="px-3 py-1.5 bg-surface-2 border border-border text-sm text-text rounded hover:border-accent hover:text-accent transition-colors"
        >
          {action}
        </button>
      ))}
    </div>
  )
}
