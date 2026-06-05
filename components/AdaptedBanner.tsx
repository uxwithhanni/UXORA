import React from 'react'

export default function AdaptedBanner() {
  return (
    <div
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl mb-4 text-sm"
      style={{
        background: 'rgba(108,99,255,0.10)',
        border: '1px solid rgba(108,99,255,0.25)',
        color: 'var(--color-accent)',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z"
          stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="rgba(108,99,255,0.3)" />
      </svg>
      <span>Adapted to your previous inputs and results</span>
    </div>
  )
}
