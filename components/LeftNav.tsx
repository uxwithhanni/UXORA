import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import type { Project } from '../types/project'
import { listProjects } from '../lib/storage'
import { logout } from '../lib/auth'

export default function LeftNav() {
  const router = useRouter()
  const { projectId } = router.query
  const [projects, setProjects] = useState<Project[]>([])
  const [openProjectId, setOpenProjectId] = useState<string | null>(null)

  useEffect(() => {
    listProjects().then(ps => setProjects(ps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
  }, [])

  useEffect(() => {
    if (typeof projectId === 'string') setOpenProjectId(projectId)
  }, [projectId])

  const openProject = projects.find(p => p.id === openProjectId)

  function handleLogout() {
    logout()
    router.push('/login')
  }

  return (
    <nav
      className="flex flex-col h-full border-r border-border bg-surface"
      style={{ width: 'var(--sidebar-width)', minWidth: 'var(--sidebar-width)' }}
    >
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <span className="text-xl font-bold text-accent tracking-wide">UXORA</span>
      </div>

      {/* Main menu */}
      <div className="flex-1 overflow-y-auto py-4 px-3">
        <button
          onClick={() => router.push('/')}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text mb-1"
        >
          🏠 Overview
        </button>
        <button
          onClick={() => router.push('/')}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text mb-1"
        >
          + Create new project
        </button>
        <button
          onClick={() => router.push('/library')}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text mb-4"
        >
          📚 Library
        </button>

        {/* Projects list */}
        <div className="text-xs font-semibold text-muted uppercase tracking-wider px-3 mb-2">Projects</div>
        {projects.slice(0, 10).map(p => (
          <div key={p.id}>
            <button
              onClick={() => { setOpenProjectId(p.id === openProjectId ? null : p.id); router.push(`/${p.id}/project-start`) }}
              className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text ${p.id === openProjectId ? 'bg-surface-2 text-accent' : ''}`}
            >
              {p.name}
            </button>

            {/* Phase tree for open project */}
            {p.id === openProjectId && openProject && (
              <div className="ml-4 mb-2">
                {openProject.phases.map(phase => (
                  <button
                    key={phase.id}
                    onClick={() => phase.status !== 'locked' && router.push(`/${p.id}/${phase.id}`)}
                    className={`w-full text-left px-3 py-1.5 text-xs rounded flex items-center gap-2
                      ${phase.status === 'locked' ? 'text-muted cursor-not-allowed' : 'hover:bg-surface-2 text-text'}
                      ${router.pathname.includes(phase.id) ? 'text-accent' : ''}`}
                  >
                    {phase.status === 'done' ? '✓' : phase.status === 'active' ? '●' : '○'}
                    {phase.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border px-3 py-3">
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-muted"
        >
          Sign out
        </button>
      </div>
    </nav>
  )
}
