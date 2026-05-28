import React from 'react'
import LeftNav from './LeftNav'
import TopNav from './TopNav'
import AuthGuard from './AuthGuard'

interface Props {
  children: React.ReactNode
  crumbs?: Array<{ label: string; href?: string }>
}

export default function AppShell({ children, crumbs }: Props) {
  return (
    <AuthGuard>
      <div className="flex h-screen overflow-hidden bg-bg">
        <LeftNav />
        <div className="flex flex-col flex-1 min-w-0">
          <TopNav crumbs={crumbs} />
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  )
}
