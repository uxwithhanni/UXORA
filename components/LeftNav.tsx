import React, { useEffect, useState, useRef } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/router'
import type { Project } from '../types/project'
import { listProjects, deleteProject } from '../lib/storage'
import { logout, getCurrentUser } from '../lib/auth'

export default function LeftNav() {
  const router = useRouter()
  const { projectId } = router.query
  const [projects, setProjects] = useState<Project[]>([])
  const [openProjectId, setOpenProjectId] = useState<string | null>(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const user = typeof window !== 'undefined' ? getCurrentUser() : null
  const initial = (user?.username?.[0] ?? '?').toUpperCase()

  useEffect(() => {
    function load() {
      listProjects().then(ps => setProjects(ps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
    }
    load()
    window.addEventListener('uxora:project-updated', load)
    return () => window.removeEventListener('uxora:project-updated', load)
  }, [router.asPath])

  useEffect(() => {
    if (typeof projectId === 'string') setOpenProjectId(projectId)
  }, [projectId])

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const UX_PHASES = new Set(['understand', 'define', 'ideation', 'design', 'testing', 'complete'])

  // Derive the currently-open project object from the id
  const openProject = projects.find(p => p.id === openProjectId) ?? null

  // Show ALL phases except 'complete' — that is rendered separately as a dedicated link below
  const visiblePhases = (openProject?.phases ?? []).filter(ph => ph.id !== 'complete')

  // Filter to projects that should show in nav (showInNav !== false)
  const navProjects = projects.filter(p => p.showInNav !== false)

  function handleLogout() {
    logout()
    router.push('/login')
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    await deleteProject(deleteTarget.id)
    setDeleteTarget(null)
    setOpenProjectId(null)
    // Navigate away if we deleted the current project
    if (deleteTarget.id === projectId) router.push('/')
  }

  // A project is "complete" if ALL UX phases are done
  function isProjectComplete(p: Project) {
    return p.phases
      .filter(ph => ['understand','define','ideation','design','testing'].includes(ph.id))
      .every(ph => ph.status === 'done')
  }

  return (
    <>
    <nav
      className="flex flex-col h-full border-r border-border bg-surface"
      style={{ width: 'var(--sidebar-width)', minWidth: 'var(--sidebar-width)' }}
    >
      {/* Logo */}
      <div className="px-5 py-4 border-b border-border flex items-center gap-2">
        <Image src="/logo.png" alt="UXORA" width={32} height={32} />
        <span className="text-base font-bold text-accent tracking-wide">UXORA</span>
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
        {navProjects.slice(0, 10).map(p => (
          <div key={p.id}>
            <div className="flex items-center group">
              <button
                onClick={() => setOpenProjectId(p.id === openProjectId ? null : p.id)}
                className={`flex-1 text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text ${p.id === openProjectId ? 'bg-surface-2 text-accent' : ''}`}
              >
                {p.name}
              </button>
              {/* Delete button — only for incomplete projects, shown on hover */}
              {!isProjectComplete(p) && (
                <button
                  onClick={e => { e.stopPropagation(); setDeleteTarget(p) }}
                  title="Delete project"
                  className="opacity-0 group-hover:opacity-100 flex-shrink-0 mr-1 p-1.5 rounded transition-opacity"
                  style={{ color: '#5a5f78' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#f87171')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#5a5f78')}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                  </svg>
                </button>
              )}
            </div>

            {/* Phase tree for open project */}
            {p.id === openProjectId && openProject && (
              <div className="ml-2 mb-2 flex flex-col gap-0.5">
                {visiblePhases.map(phase => {
                  const isActive = router.pathname.includes(phase.id)
                  const isDone = phase.status === 'done'
                  const isLocked = phase.status === 'locked'
                  const isNavigable = true
                  const isCurrent = openProject?.currentPhase === phase.id && !isDone && !isActive

                  return (
                    <button
                      key={phase.id}
                      onClick={() => isNavigable && router.push(`/${p.id}/${phase.id}`)}
                      className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors"
                      style={{
                        cursor: isNavigable ? 'pointer' : 'default',
                        background: isActive
                          ? 'rgba(108,99,255,0.15)'
                          : isCurrent
                            ? 'rgba(108,99,255,0.07)'
                            : isDone
                              ? 'rgba(52,211,153,0.06)'
                              : 'transparent',
                      }}
                      onMouseEnter={e => {
                        if (isNavigable && !isActive)
                          (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLButtonElement).style.background = isActive
                          ? 'rgba(108,99,255,0.15)'
                          : isCurrent
                            ? 'rgba(108,99,255,0.07)'
                            : isDone
                              ? 'rgba(52,211,153,0.06)'
                              : 'transparent'
                      }}
                    >
                      {/* Status icon */}
                      <span
                        className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center"
                        style={{
                          background: isDone
                            ? 'rgba(52,211,153,0.15)'
                            : isActive
                              ? 'rgba(108,99,255,0.2)'
                              : 'transparent',
                          border: isDone
                            ? '1.5px solid #34d399'
                            : isActive
                              ? '1.5px solid rgba(108,99,255,0.6)'
                              : isLocked
                                ? '1.5px solid #3d4466'
                                : '1.5px solid #555a7a',
                        }}
                      >
                        {isDone ? (
                          <svg width="8" height="7" viewBox="0 0 10 8" fill="none">
                            <path d="M1 4L4 7L9 1" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : isActive ? (
                          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#6c63ff', display: 'block' }} />
                        ) : isLocked ? (
                          <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#3d4466', display: 'block' }} />
                        ) : (
                          <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#555a7a', display: 'block' }} />
                        )}
                      </span>

                      {/* Label */}
                      <span
                        className="text-xs font-medium leading-tight flex items-center gap-1.5 flex-1"
                        style={{
                          color: isDone
                            ? '#34d399'
                            : isActive
                              ? '#c4c0ff'
                              : isLocked
                                ? '#6b7099'
                                : '#a0a6bc',
                        }}
                      >
                        {phase.label}
                        {isCurrent && (
                          <span
                            className="inline-block rounded"
                            style={{ background: 'rgba(108,99,255,0.25)', color: '#9d96ff', fontSize: 9, padding: '1px 5px', lineHeight: '14px' }}
                          >
                            Continue
                          </span>
                        )}
                        {isLocked && (
                          <span style={{ fontSize: 9, color: '#4a5075', marginLeft: 'auto' }}>upcoming</span>
                        )}
                      </span>
                    </button>
                  )
                })}

                {/* Complete summary link — shown when all UX phases are done */}
                {openProject.phases.filter(ph => ['understand','define','ideation','design','testing'].includes(ph.id)).every(ph => ph.status === 'done') && (
                  <button
                    onClick={() => router.push(`/${p.id}/complete`)}
                    className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors"
                    style={{
                      background: router.pathname.endsWith('/complete') ? 'rgba(52,211,153,0.15)' : 'transparent',
                      color: '#34d399',
                    }}
                    onMouseEnter={e => { if (!router.pathname.endsWith('/complete')) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(52,211,153,0.08)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = router.pathname.endsWith('/complete') ? 'rgba(52,211,153,0.15)' : 'transparent' }}
                  >
                    <span className="w-4 h-4 rounded-full flex items-center justify-center text-xs flex-shrink-0" style={{ background: 'rgba(52,211,153,0.15)', border: '1.5px solid #34d399' }}>✓</span>
                    <span className="text-xs font-semibold">Complete</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer — profile + sign out */}
      <div
        className="border-t px-3 py-3 flex-shrink-0"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <div className="flex items-center gap-2">

          {/* Profile pill with dropdown */}
          <div ref={profileRef} className="relative flex-1 min-w-0">
            <button
              onClick={() => setProfileOpen(o => !o)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl transition-colors text-left"
              style={{ background: profileOpen ? 'var(--color-surface-2)' : 'transparent' }}
              onMouseEnter={e => { if (!profileOpen) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)' }}
              onMouseLeave={e => { if (!profileOpen) (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
            >
              {/* Avatar */}
              <span
                className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--color-accent)', color: '#fff' }}
              >
                {initial}
              </span>
              {/* Username */}
              <span className="text-sm font-medium truncate flex-1" style={{ color: '#c0c4d6' }}>
                {user?.username ?? 'Account'}
              </span>
              {/* Chevron */}
              <svg
                width="14" height="14" viewBox="0 0 24 24" fill="none"
                className="flex-shrink-0 transition-transform duration-200"
                style={{
                  color: '#5a5f78',
                  transform: profileOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              >
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {/* Dropdown */}
            {profileOpen && (
              <div
                className="absolute bottom-full left-0 mb-2 w-full rounded-xl py-1 overflow-hidden"
                style={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-border)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
                  minWidth: 180,
                }}
              >
                <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--color-border)' }}>
                  <p className="text-xs font-semibold" style={{ color: '#e8eaf0' }}>{user?.username}</p>
                  <p className="text-xs" style={{ color: '#5a5f78' }}>UXORA account</p>
                </div>
                {[
                  { icon: '⚙️', label: 'Settings', onClick: () => {} },
                  { icon: '🎨', label: 'Appearance', onClick: () => {} },
                  { icon: '📚', label: 'Library', onClick: () => router.push('/library') },
                ].map(item => (
                  <button
                    key={item.label}
                    onClick={() => { setProfileOpen(false); item.onClick() }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors text-left"
                    style={{ color: '#a0a6bc' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}
                  >
                    <span className="text-base leading-none">{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sign out button */}
          <button
            onClick={handleLogout}
            title="Sign out"
            className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-xl transition-colors"
            style={{ color: '#5a5f78' }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.color = '#f87171'
              ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(248,113,113,0.08)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.color = '#5a5f78'
              ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
            }}
          >
            {/* Sign-out arrow icon */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="16,17 21,12 16,7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

        </div>
      </div>
    </nav>

    {/* Delete confirmation modal */}
    {deleteTarget && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        onClick={() => setDeleteTarget(null)}
      >
        <div
          className="rounded-2xl p-6 w-full max-w-sm"
          style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
          onClick={e => e.stopPropagation()}
        >
          <div className="text-3xl mb-4 text-center">🗑️</div>
          <h2 className="text-base font-bold text-center mb-2" style={{ color: '#e8eaf0' }}>
            Delete project?
          </h2>
          <p className="text-sm text-center mb-6" style={{ color: '#8b91a8' }}>
            "<strong style={{ color: '#c0c4d6' }}>{deleteTarget.name}</strong>" and all its data will be permanently deleted. This cannot be undone.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setDeleteTarget(null)}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-surface-2)', color: '#e8eaf0', border: '1.5px solid var(--color-border)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.4)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1.5px solid rgba(239,68,68,0.3)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.25)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.15)')}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
