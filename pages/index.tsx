import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/router'
import AuthGuard from '../components/AuthGuard'
import { createProject } from '../lib/project'
import { saveProject, listProjects } from '../lib/storage'
import { getCurrentUser } from '../lib/auth'
import type { Project } from '../types/project'

// ── Explore methods data ──────────────────────────────────────────────────────
interface ExploreMethod {
  id: string
  emoji: string
  label: string
  description: string
  phase: string
  phaseColor: string
  href: string
}

const EXPLORE_METHODS: ExploreMethod[] = [
  {
    id: 'user-interview',
    emoji: '🎤',
    label: 'User Interview Guide',
    description: 'Generate a tailored interview script based on your product and goals.',
    phase: 'Understand',
    phaseColor: '#60a5fa',
    href: '/library',
  },
  {
    id: 'user-stories',
    emoji: '📖',
    label: 'User Stories',
    description: 'Turn product ideas into structured user stories ready for development.',
    phase: 'Define',
    phaseColor: '#a78bfa',
    href: '/library',
  },
  {
    id: 'persona',
    emoji: '👤',
    label: 'Persona Builder',
    description: 'Create realistic user personas from research insights or assumptions.',
    phase: 'Define',
    phaseColor: '#a78bfa',
    href: '/library',
  },
  {
    id: 'survey',
    emoji: '📊',
    label: 'Survey Designer',
    description: 'Design a quantitative user research survey with the right questions.',
    phase: 'Understand',
    phaseColor: '#60a5fa',
    href: '/library',
  },
  {
    id: 'how-might-we',
    emoji: '💡',
    label: 'How Might We',
    description: 'Generate creative "How Might We" prompts to kick off ideation workshops.',
    phase: 'Ideation',
    phaseColor: '#fbbf24',
    href: '/library',
  },
  {
    id: 'journey-map',
    emoji: '🗺️',
    label: 'User Journey Map',
    description: 'Build a user journey map to visualise touchpoints and pain points.',
    phase: 'Define',
    phaseColor: '#a78bfa',
    href: '/library',
  },
  {
    id: 'usability-test',
    emoji: '🧪',
    label: 'Usability Test Plan',
    description: 'Create a structured testing script with tasks, goals and evaluation criteria.',
    phase: 'Testing',
    phaseColor: '#34d399',
    href: '/library',
  },
  {
    id: 'competitive-analysis',
    emoji: '🔍',
    label: 'Competitive Analysis',
    description: 'Analyse competitors with a structured framework to find your design edge.',
    phase: 'Understand',
    phaseColor: '#60a5fa',
    href: '/library',
  },
]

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
      <div className="h-screen bg-bg flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-8 py-5 border-b border-border flex-shrink-0">
          <Image src="/logo.png" alt="UXORA" width={36} height={36} />
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/library')} className="text-sm text-muted hover:text-text transition-colors">Library</button>
            {user && <span className="text-sm text-muted">Hi, {user.username}</span>}
          </div>
        </header>

        {/* Content — vertically centered, no scroll */}
        <main className="flex-1 flex flex-col items-center justify-center px-6 min-h-0">
          <Image src="/logo.png" alt="UXORA" width={100} height={100} className="mb-5" priority />
          <h1 className="text-4xl font-bold text-text mb-2 text-center">What are we building today?</h1>
          <p className="text-muted text-center mb-7 max-w-md text-sm">UXORA guides you step by step through the design thinking process toward a user-friendly product.</p>

          {/* Prompt input */}
          <div className="w-full max-w-xl mb-8">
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
            <div className="w-full max-w-xl mb-8">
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

          {/* ── Library CTA ── */}
          <div className="w-full max-w-xl mb-6">
            <button
              onClick={() => router.push('/library')}
              className="w-full flex items-center gap-4 rounded-2xl px-5 py-4 transition-colors text-left"
              style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.4)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              <div className="text-3xl flex-shrink-0">📚</div>
              <div>
                <p className="font-semibold text-sm" style={{ color: '#e8eaf0' }}>Library</p>
                <p className="text-xs mt-0.5" style={{ color: '#8b91a8' }}>
                  All generated files and completed projects — find personas, user stories, questionnaires and more.
                </p>
              </div>
              <svg className="ml-auto flex-shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: '#5a5f78' }}>
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </button>
          </div>

          {/* ── Explore carousel ── */}
          <div className="w-full max-w-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-semibold text-muted uppercase tracking-wider">Explore</p>
              </div>
              <button
                onClick={() => router.push('/library')}
                className="text-xs font-medium transition-colors"
                style={{ color: 'var(--color-accent)' }}
                onMouseEnter={e => (e.currentTarget.style.opacity = '0.75')}
                onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              >
                View all →
              </button>
            </div>

            {/* Single-row horizontal carousel */}
            <div
              className="carousel-row flex gap-3 overflow-x-auto pb-1"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {EXPLORE_METHODS.map(method => (
                <button
                  key={method.id}
                  onClick={() => router.push(method.href)}
                  className="text-left rounded-2xl p-4 transition-all flex-shrink-0"
                  style={{
                    width: 180,
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLButtonElement).style.border = `1px solid ${method.phaseColor}55`
                    ;(e.currentTarget as HTMLButtonElement).style.background = `${method.phaseColor}08`
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLButtonElement).style.border = '1px solid var(--color-border)'
                    ;(e.currentTarget as HTMLButtonElement).style.background = 'var(--color-surface)'
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-base mb-2.5"
                    style={{ background: `${method.phaseColor}15` }}
                  >
                    {method.emoji}
                  </div>
                  <p className="text-sm font-semibold mb-1 leading-tight" style={{ color: '#e8eaf0' }}>
                    {method.label}
                  </p>
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded-full"
                    style={{
                      background: `${method.phaseColor}15`,
                      color: method.phaseColor,
                      border: `1px solid ${method.phaseColor}33`,
                    }}
                  >
                    {method.phase}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </main>
      </div>
    </AuthGuard>
  )
}
