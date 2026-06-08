import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../../components/AppShell'
import PhaseContent from '../../components/PhaseContent'
import { getProject, saveProject, listAllChatEntries } from '../../lib/storage'
import type { Project, ChatEntry } from '../../types/project'

const PHASE_ORDER = [
  { id: 'understand', label: 'Understand', emoji: '🔍' },
  { id: 'define', label: 'Define', emoji: '🎯' },
  { id: 'ideation', label: 'Ideation', emoji: '💡' },
  { id: 'design', label: 'Design', emoji: '🎨' },
  { id: 'testing', label: 'Testing', emoji: '🧪' },
]

function DownloadButton({ label, content }: { label: string; content: string }) {
  return (
    <button
      onClick={() => {
        const blob = new Blob([content], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = label
        a.click()
        URL.revokeObjectURL(url)
      }}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
      style={{ background: 'rgba(108,99,255,0.12)', border: '1px solid rgba(108,99,255,0.3)', color: '#a5b4fc' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.6)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.3)')}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      {label}
    </button>
  )
}

function PhaseSummarySection({ label, emoji, entries }: { label: string; emoji: string; entries: ChatEntry[] }) {
  const completion = entries
    .filter(e => e.isOutcome && e.role === 'assistant' && e.heading?.toLowerCase().includes('complete'))
    .slice(-1)[0]
  const artifacts = entries.filter(e => e.researchContent && e.researchLabel && e.role === 'assistant')

  if (!completion && artifacts.length === 0) return null

  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center text-base flex-shrink-0"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}
        >
          {emoji}
        </div>
        <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>{label}</h2>
        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(52,211,153,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)' }}>
          ✓ Complete
        </span>
      </div>

      {completion && (
        <div className="rounded-xl px-5 py-4 mb-3" style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)' }}>
          <PhaseContent content={completion.content} />
        </div>
      )}

      {artifacts.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {artifacts.map((e, i) => (
            <DownloadButton key={i} label={e.researchLabel!} content={e.researchContent!} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function CompletePage() {
  const router = useRouter()
  const projectId = router.query.projectId as string
  const [project, setProject] = useState<Project | null>(null)
  const [allEntries, setAllEntries] = useState<Record<string, ChatEntry[]>>({})
  const [loading, setLoading] = useState(true)
  const [showInNav, setShowInNav] = useState(true)

  useEffect(() => {
    if (!projectId) return
    Promise.all([getProject(projectId), listAllChatEntries(projectId)]).then(([p, entries]) => {
      if (p) {
        setProject(p)
        setShowInNav(p.showInNav !== false)
        // Mark all UX phases as done
        const updated: Project = {
          ...p,
          updatedAt: new Date().toISOString(),
          phases: p.phases.map(ph => ({ ...ph, status: 'done' as const })),
          currentPhase: 'complete',
        }
        saveProject(updated).catch(console.error)
        setProject(updated)
      }
      setAllEntries(entries)
      setLoading(false)
    })
  }, [projectId])

  async function toggleShowInNav(val: boolean) {
    setShowInNav(val)
    if (!project) return
    const updated = { ...project, showInNav: val, updatedAt: new Date().toISOString() }
    await saveProject(updated)
    setProject(updated)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
      Loading…
    </div>
  )

  return (
    <AppShell crumbs={[{ label: project?.name ?? 'Project', href: `/${projectId}/understand` }, { label: 'Complete' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-2xl mx-auto w-full">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="text-5xl mb-4">🎉</div>
            <h1 className="text-2xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
              {project?.name} — complete!
            </h1>
            <p className="text-sm" style={{ color: '#8b91a8' }}>
              You have completed the full Design Thinking cycle. Here is a summary of everything you created.
            </p>
          </div>

          {/* Phase summaries */}
          {PHASE_ORDER.map(({ id, label, emoji }) => (
            <PhaseSummarySection
              key={id}
              label={label}
              emoji={emoji}
              entries={allEntries[id] ?? []}
            />
          ))}

          {/* Show in nav toggle */}
          <div
            className="rounded-xl px-5 py-4 mb-6 flex items-center justify-between gap-4"
            style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Keep in side navigation</p>
              <p className="text-xs mt-0.5" style={{ color: '#8b91a8' }}>
                This project is always available in the Library regardless of this setting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleShowInNav(!showInNav)}
              className="relative flex-shrink-0 w-11 h-6 rounded-full transition-colors"
              style={{ background: showInNav ? 'rgba(108,99,255,0.8)' : '#3d4466' }}
            >
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform"
                style={{ transform: showInNav ? 'translateX(22px)' : 'translateX(2px)' }}
              />
            </button>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button
              onClick={() => router.push('/library')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'rgba(108,99,255,0.85)', color: '#fff' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(108,99,255,1)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(108,99,255,0.85)')}
            >
              📚 Open Library
            </button>
            <button
              onClick={() => router.push('/')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-surface-2)', color: '#e8eaf0', border: '1.5px solid var(--color-border)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.5)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              🏠 Go to start screen
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

