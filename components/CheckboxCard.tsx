import React, { useEffect, useMemo, useState } from 'react'
import type { CheckboxItem } from '../types/project'

interface Props {
  items: CheckboxItem[]
  action: string
  onAction: (selected: CheckboxItem[]) => void
}

function normalizeItems(items: CheckboxItem[]): CheckboxItem[] {
  return items.map(item => ({
    ...item,
    checked: item.required ? true : !!item.checked,
  }))
}

export default function CheckboxCard({ items, action, onAction }: Props) {
  const [localItems, setLocalItems] = useState<CheckboxItem[]>(() => normalizeItems(items))

  useEffect(() => {
    setLocalItems(normalizeItems(items))
  }, [items])

  const selectedItems = useMemo(
    () => localItems.filter(item => item.required || item.checked),
    [localItems],
  )

  function toggleItem(id: string) {
    setLocalItems(current => current.map(item => {
      if (item.id !== id || item.required) return item
      return { ...item, checked: !item.checked }
    }))
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="space-y-2.5">
        {localItems.map(item => {
          const checked = item.required || !!item.checked
          return (
            <button
              key={item.id}
              type="button"
              role="checkbox"
              aria-checked={checked}
              aria-label={item.label}
              disabled={item.required}
              onClick={() => toggleItem(item.id)}
              className="w-full rounded-2xl border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-100"
              style={{
                background: 'var(--color-surface-2)',
                borderColor: checked ? 'var(--color-accent)' : 'var(--color-border)',
                boxShadow: checked ? '0 0 0 1px rgba(108,99,255,0.15) inset' : 'none',
              }}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-md border transition-colors"
                  style={{
                    borderColor: checked ? 'var(--color-accent)' : 'var(--color-border)',
                    background: checked ? 'var(--color-accent)' : 'transparent',
                    color: '#fff',
                  }}
                >
                  {checked && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium" style={{ color: '#e8eaf0' }}>
                    {item.label}
                  </span>
                  {item.description && (
                    <span className="mt-1 block text-xs" style={{ color: '#8b91a8' }}>
                      {item.description}
                    </span>
                  )}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => onAction(selectedItems)}
        className="w-full rounded-xl px-4 py-3 text-sm font-semibold transition-colors"
        style={{ background: 'var(--color-accent)', color: '#fff' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
      >
        {action}
      </button>
    </div>
  )
}
