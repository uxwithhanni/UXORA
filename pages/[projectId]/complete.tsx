import React, { useEffect } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../../components/AppShell'
import { usePhase } from '../../lib/usePhase'

export default function CompletePage() {
  const { project, loading, completePhase } = usePhase('complete')
  const router = useRouter()

  useEffect(() => {
    if (!loading && project) {
      completePhase(undefined)
    }
  }, [loading])

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <AppShell crumbs={[{ label: project?.name || 'Project' }, { label: 'Complete' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-12 max-w-2xl mx-auto w-full">
        <div className="text-center mb-10">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold text-text mb-2">Development Process Complete!</h1>
          <p className="text-muted">Congratulations on completing the full Design Thinking cycle.</p>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 mb-6">
          <h2 className="font-semibold text-text mb-4">What you accomplished</h2>
          <div className="space-y-3">
            {[
              { phase: 'Project Start', summary: 'Defined the project scope and collected key information' },
              { phase: 'Kick Off', summary: 'Aligned team on goals, target group, and framework conditions' },
              { phase: 'Project Plan', summary: 'Created a tailored development roadmap' },
              { phase: 'Understand', summary: 'Researched users, conducted interviews, and analysed the usage context' },
              { phase: 'Define', summary: 'Created personas, user journeys, and a problem statement' },
              { phase: 'Ideation', summary: 'Generated, clustered, and prioritised creative ideas' },
              { phase: 'Design', summary: 'Developed a concept and created design proposals' },
              { phase: 'Testing', summary: 'Validated the design through usability testing and evaluated results' },
            ].map(({ phase, summary }) => (
              <div key={phase} className="flex items-start gap-3">
                <span className="text-green-500 mt-0.5 shrink-0">✓</span>
                <div>
                  <span className="font-medium text-sm text-text">{phase}</span>
                  <p className="text-xs text-muted">{summary}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => router.push('/')}
            className="flex-1 bg-accent hover:bg-accent-hover text-white font-medium py-3 rounded-xl transition-colors"
          >
            Start a New Project
          </button>
          <button
            onClick={() => router.push('/library')}
            className="flex-1 bg-surface border border-border hover:border-accent text-text font-medium py-3 rounded-xl transition-colors"
          >
            View Library
          </button>
        </div>
      </div>
    </AppShell>
  )
}
