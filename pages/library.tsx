import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../components/AppShell'
import { listLibraryItems, listProjects } from '../lib/storage'
import type { LibraryItem, Project } from '../types/project'

const TEMPLATE_KEYWORDS = ['persona template', 'customer journey template', 'user journey template', 'journey map template']

function isTemplate(item: LibraryItem): boolean {
  const name = item.filename.toLowerCase()
  return TEMPLATE_KEYWORDS.some(kw => name.includes(kw)) ||
    item.keywords.some(kw => TEMPLATE_KEYWORDS.some(tk => kw.toLowerCase().includes(tk)))
}

const FILE_TYPE_MAP: Array<[string, string]> = [
  ['interview', 'Interview Guide'],
  ['research', 'User Research'],
  ['user stor', 'User Stories'],
  ['problem statement', 'Problem Statement'],
  ['pov', 'POV Statement'],
  ['persona', 'Persona'],
  ['concept', 'Concept Sheet'],
  ['questionnaire', 'Questionnaire'],
  ['design', 'Design File'],
]

function getFileTypeLabel(item: LibraryItem): string {
  const name = item.filename.toLowerCase()
  for (const [kw, label] of FILE_TYPE_MAP) {
    if (name.includes(kw) || item.keywords.some(k => k.toLowerCase().includes(kw))) return label
  }
  return item.fileType.toUpperCase()
}

const PHASE_ROUTE_LABELS = [
  { id: 'understand', label: 'Understand', emoji: '🔍' },
  { id: 'define', label: 'Define', emoji: '🎯' },
  { id: 'ideation', label: 'Ideation', emoji: '💡' },
  { id: 'design', label: 'Design', emoji: '🎨' },
  { id: 'testing', label: 'Testing', emoji: '🧪' },
  { id: 'complete', label: 'Summary', emoji: '✅' },
]

export default function LibraryPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'files' | 'projects'>('files')
  const [items, setItems] = useState<LibraryItem[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterProject, setFilterProject] = useState('')

  useEffect(() => {
    listLibraryItems().then(all => setItems(all.filter(i => !isTemplate(i))))
    listProjects().then(ps => setProjects(ps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))))
  }, [])

  const completedProjects = projects.filter(p =>
    p.phases.filter(ph => ['understand','define','ideation','design','testing'].includes(ph.id)).every(ph => ph.status === 'done')
  )

  const projectNames = Array.from(new Set(items.map(i => i.projectName)))
  const fileTypeLabels = Array.from(new Set(items.map(i => getFileTypeLabel(i)))).sort()

  const filtered = items.filter(item => {
    const matchSearch = !search || item.filename.toLowerCase().includes(search.toLowerCase()) ||
      item.keywords.some(k => k.toLowerCase().includes(search.toLowerCase()))
    const matchType = !filterType || getFileTypeLabel(item) === filterType
    const matchProject = !filterProject || item.projectName === filterProject
    return matchSearch && matchType && matchProject
  })

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '6px 16px',
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    background: active ? 'rgba(108,99,255,0.15)' : 'transparent',
    color: active ? '#c4c0ff' : '#8b91a8',
    border: active ? '1.5px solid rgba(108,99,255,0.3)' : '1.5px solid transparent',
  })

  return (
    <AppShell crumbs={[{ label: 'Library' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-2" style={{ color: '#e8eaf0' }}>Library</h1>
          <p className="text-sm mb-6" style={{ color: '#8b91a8' }}>
            All generated files from your projects are saved here. Use filters to find specific outputs, or browse completed projects.
          </p>

          {/* Tab bar */}
          <div className="flex gap-2 mb-6">
            <button style={tabBtnStyle(tab === 'files')} onClick={() => setTab('files')}>📄 Generated Files</button>
            <button style={tabBtnStyle(tab === 'projects')} onClick={() => setTab('projects')}>🚀 Completed Projects</button>
          </div>

          {tab === 'files' && (
            <>
              {/* Filters */}
              <div className="flex gap-3 mb-5 flex-wrap">
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search files…"
                  className="flex-1 min-w-40 rounded-xl px-4 py-2 text-sm outline-none"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#e8eaf0' }}
                />
                <select
                  value={filterType}
                  onChange={e => setFilterType(e.target.value)}
                  className="rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#e8eaf0' }}
                >
                  <option value="">All file types</option>
                  {fileTypeLabels.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <select
                  value={filterProject}
                  onChange={e => setFilterProject(e.target.value)}
                  className="rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#e8eaf0' }}
                >
                  <option value="">All projects</option>
                  {projectNames.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-20" style={{ color: '#5a5f78' }}>
                  <div className="text-4xl mb-3">📂</div>
                  <p className="font-medium" style={{ color: '#8b91a8' }}>No files yet</p>
                  <p className="text-sm mt-1">Files generated in your projects will appear here.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filtered.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 rounded-xl px-4 py-3"
                      style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
                    >
                      <div className="text-2xl flex-shrink-0">
                        {item.fileType === 'pdf' ? '📄' : item.fileType === 'png' ? '🖼️' : '📋'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: '#e8eaf0' }}>{item.filename}</p>
                        <p className="text-xs mt-0.5" style={{ color: '#5a5f78' }}>
                          {item.projectName} · {getFileTypeLabel(item)} · {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {item.url && (
                        <a
                          href={item.url}
                          download={item.filename}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium flex-shrink-0"
                          style={{ background: 'rgba(108,99,255,0.12)', color: '#a5b4fc', border: '1px solid rgba(108,99,255,0.3)' }}
                        >
                          ⬇ Download
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'projects' && (
            <>
              {completedProjects.length === 0 ? (
                <div className="text-center py-20" style={{ color: '#5a5f78' }}>
                  <div className="text-4xl mb-3">🚀</div>
                  <p className="font-medium" style={{ color: '#8b91a8' }}>No completed projects yet</p>
                  <p className="text-sm mt-1">Projects where all phases are done will appear here.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {completedProjects.map(p => (
                    <div
                      key={p.id}
                      className="rounded-xl p-5"
                      style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="font-bold text-sm" style={{ color: '#e8eaf0' }}>{p.name}</p>
                          <p className="text-xs mt-0.5" style={{ color: '#5a5f78' }}>
                            Completed {new Date(p.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={() => router.push(`/${p.id}/complete`)}
                          className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                          style={{ background: 'rgba(52,211,153,0.12)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)' }}
                        >
                          ✅ Full summary
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {PHASE_ROUTE_LABELS.map(({ id, label, emoji }) => (
                          <button
                            key={id}
                            onClick={() => router.push(`/${p.id}/${id}`)}
                            className="text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
                            style={{ background: 'var(--color-surface-2)', color: '#a0a6bc', border: '1.5px solid var(--color-border)' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(108,99,255,0.4)'; (e.currentTarget as HTMLButtonElement).style.color = '#c4c0ff' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'; (e.currentTarget as HTMLButtonElement).style.color = '#a0a6bc' }}
                          >
                            {emoji} {label}
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
                        <button
                          onClick={() => router.push(`/${p.id}/${p.currentPhase || 'understand'}`)}
                          className="text-xs font-medium transition-colors"
                          style={{ color: 'var(--color-accent)' }}
                          onMouseEnter={e => (e.currentTarget.style.opacity = '0.7')}
                          onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
                        >
                          Open project →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}


const FILE_TYPE_ICONS: Record<string, string> = { pdf: '📄', png: '🖼️', json: '📋' }
