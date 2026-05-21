import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AuthGuard from '../components/AuthGuard'
import { createProject } from '../lib/project'
import { saveProject, listProjects } from '../lib/storage'
import { getCurrentUser } from '../lib/auth'
import type { Project } from '../types/project'

export default function HomePage() {
  const router = useRouter()
  const [prompt, setPrompt] = useState('')
  const [recentProjects, setRecentProjects] = useState<Project[]>([])
  const user = typeof window !== 'undefined' ? getCurrentUser() : null

  useEffect(() => {
    listProjects().then(ps =>
      setRecentProjects(ps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3))
    )
  }, [])

  async function handleNewProject() {
    const p = createProject(prompt.trim() || undefined)
    await saveProject(p)
    router.push('/introduction')
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleNewProject() }
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg flex flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between px-8 py-5 border-b border-border">
          <span className="text-xl font-bold text-accent">UXORA</span>
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/library')} className="text-sm text-muted hover:text-text transition-colors">Library</button>
            {user && <span className="text-sm text-muted">Hi, {user.username}</span>}
          </div>
        </header>

        {/* Hero */}
        <main className="flex-1 flex flex-col items-center justify-center px-6 -mt-16">
          <h1 className="text-4xl font-bold text-text mb-2 text-center">What are we building today?</h1>
          <p className="text-muted text-center mb-8 max-w-md">UXORA guides you step by step through the design thinking process toward a user-friendly product.</p>

          {/* Prompt input */}
          <div className="w-full max-w-xl">
            <div className="flex items-center bg-surface border border-border rounded-2xl px-5 py-4 gap-3 focus-within:border-accent transition-colors">
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your product idea, or click New Project to start fresh…"
                rows={2}
                className="flex-1 bg-transparent resize-none outline-none text-sm text-text placeholder-muted"
              />
              <button
                onClick={handleNewProject}
                className="shrink-0 px-5 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-xl transition-colors"
              >
                New Project
              </button>
            </div>
          </div>

          {/* Recent projects */}
          {recentProjects.length > 0 && (
            <div className="w-full max-w-xl mt-10">
              <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">Recent projects</p>
              <div className="space-y-2">
                {recentProjects.map(p => (
                  <button
                    key={p.id}
                    onClick={() => router.push(`/${p.id}/${p.currentPhase || 'project-start'}`)}
                    className="w-full flex items-center justify-between bg-surface border border-border rounded-xl px-4 py-3 hover:border-accent transition-colors text-left group"
                  >
                    <div>
                      <p className="text-sm font-medium text-text group-hover:text-accent transition-colors">{p.name}</p>
                      <p className="text-xs text-muted mt-0.5">{new Date(p.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                    <span className="text-muted text-lg">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  )
}
