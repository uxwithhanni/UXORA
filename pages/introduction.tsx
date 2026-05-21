import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../components/AppShell'
import { listProjects } from '../lib/storage'
import type { Project } from '../types/project'

export default function IntroductionPage() {
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)

  useEffect(() => {
    listProjects().then(ps => {
      const latest = ps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
      if (latest) setProject(latest)
    })
  }, [])

  function goToPhase(phase: 'project-start' | 'kick-off') {
    if (project) router.push(`/${project.id}/${phase}`)
  }

  return (
    <AppShell crumbs={[{ label: 'Introduction' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8 max-w-2xl mx-auto w-full">
        <h1 className="text-2xl font-bold text-text mb-2">Welcome to UXORA</h1>
        <p className="text-muted text-sm mb-6">Your AI-powered design thinking coach</p>

        <div className="bg-surface border border-border rounded-2xl p-6 mb-6 space-y-4 text-sm text-text/90 leading-relaxed">
          <p>UXORA is a multi-agent AI system that guides you step by step through the entire product development process — from the first idea to a tested, user-friendly product.</p>
          <p>You will move through <strong className="text-text">8 phases</strong> based on the Design Thinking process: Project Start, Kick Off, Project Plan, Understand, Define, Ideation, Design, and Testing.</p>
          <p>At each step, UXORA explains what to do, recommends methods, generates templates and documents for you, and adapts everything to your specific project context.</p>
          <p>You can upload your own documents or provide input at any time to make the results even more tailored to your needs.</p>
        </div>

        <div className="space-y-3 mb-6">
          <p className="text-sm font-medium text-text">Where would you like to start?</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => goToPhase('project-start')}
              className="flex flex-col items-start bg-surface border border-border rounded-xl p-4 hover:border-accent transition-colors group text-left"
            >
              <span className="text-2xl mb-2">📋</span>
              <span className="font-semibold text-sm text-text group-hover:text-accent transition-colors">Project Start</span>
              <span className="text-xs text-muted mt-1">Answer questions to create an individual project plan</span>
            </button>
            <button
              onClick={() => goToPhase('kick-off')}
              className="flex flex-col items-start bg-surface border border-border rounded-xl p-4 hover:border-accent transition-colors group text-left"
            >
              <span className="text-2xl mb-2">🚀</span>
              <span className="font-semibold text-sm text-text group-hover:text-accent transition-colors">Project Kick Off</span>
              <span className="text-xs text-muted mt-1">Create a kickoff checklist and jump straight in</span>
            </button>
          </div>
        </div>

        <button
          onClick={() => project && router.push(`/${project.id}/project-start`)}
          className="text-sm text-muted hover:text-text transition-colors underline"
        >
          Skip introduction
        </button>
      </div>
    </AppShell>
  )
}
