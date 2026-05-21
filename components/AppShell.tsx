import React from 'react'
import LeftNav from './LeftNav'
import TopNav from './TopNav'
import RightPanel from './RightPanel'
import AuthGuard from './AuthGuard'

interface Props {
  children: React.ReactNode
  crumbs?: Array<{ label: string; href?: string }>
  rightPanel?: React.ReactNode
}

export default function AppShell({ children, crumbs, rightPanel }: Props) {
  return (
    <AuthGuard>
      <div className="flex h-screen overflow-hidden bg-bg">
        <LeftNav />
        <div className="flex flex-col flex-1 min-w-0">
          <TopNav crumbs={crumbs} />
          <div className="flex flex-1 min-h-0">
            {/* Left gutter 200px */}
            <div style={{ minWidth: '200px', maxWidth: '200px' }} className="shrink-0" />
            {/* Main content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
              {children}
            </main>
            <RightPanel>{rightPanel}</RightPanel>
          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
