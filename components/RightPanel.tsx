import React from 'react'

interface Props {
  children?: React.ReactNode
}

export default function RightPanel({ children }: Props) {
  return (
    <aside
      className="border-l border-border bg-surface h-full overflow-y-auto shrink-0"
      style={{ width: 'var(--right-panel-width)', minWidth: 'var(--right-panel-width)' }}
    >
      {children || (
        <div className="p-4 text-xs text-muted">
          <p className="font-semibold mb-2">Context</p>
          <p>Tips and relevant info will appear here.</p>
        </div>
      )}
    </aside>
  )
}
