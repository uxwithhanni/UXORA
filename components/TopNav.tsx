import React from 'react'
import { useRouter } from 'next/router'

interface Crumb { label: string; href?: string }

interface Props {
  crumbs?: Crumb[]
}

export default function TopNav({ crumbs = [] }: Props) {
  const router = useRouter()

  return (
    <header className="h-14 border-b border-border bg-surface flex items-center justify-between px-6 shrink-0">
      <nav className="flex items-center gap-1 text-sm text-muted">
        <button onClick={() => router.push('/')} className="hover:text-text transition-colors">Home</button>
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            <span className="mx-1">/</span>
            {c.href
              ? <button onClick={() => router.push(c.href!)} className="hover:text-text transition-colors">{c.label}</button>
              : <span className="text-text">{c.label}</span>
            }
          </React.Fragment>
        ))}
      </nav>
      <button className="px-3 py-1.5 text-sm border border-border rounded hover:border-accent hover:text-accent transition-colors">
        Share
      </button>
    </header>
  )
}
