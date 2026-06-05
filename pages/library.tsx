import React, { useEffect, useState } from 'react'
import AppShell from '../components/AppShell'
import { listLibraryItems } from '../lib/storage'
import type { LibraryItem } from '../types/project'

const FILE_TYPE_ICONS: Record<string, string> = { pdf: '📄', png: '🖼️', json: '📋' }

export default function LibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([])
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterProject, setFilterProject] = useState('')

  useEffect(() => {
    listLibraryItems().then(setItems)
  }, [])

  const projects = Array.from(new Set(items.map(i => i.projectName)))

  const filtered = items.filter(item => {
    const matchSearch = !search || item.filename.toLowerCase().includes(search.toLowerCase()) || item.keywords.some(k => k.toLowerCase().includes(search.toLowerCase()))
    const matchType = !filterType || item.fileType === filterType
    const matchProject = !filterProject || item.projectName === filterProject
    return matchSearch && matchType && matchProject
  })

  return (
    <AppShell crumbs={[{ label: 'Library' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-text mb-6">Library</h1>

          {/* Search and filters */}
          <div className="flex gap-3 mb-6 flex-wrap">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by filename or keyword…"
              className="flex-1 min-w-48 bg-surface border border-border rounded-lg px-4 py-2 text-sm text-text outline-none focus:border-accent"
            />
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text outline-none focus:border-accent"
            >
              <option value="">All types</option>
              <option value="pdf">PDF</option>
              <option value="png">PNG</option>
              <option value="json">JSON</option>
            </select>
            <select
              value={filterProject}
              onChange={e => setFilterProject(e.target.value)}
              className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text outline-none focus:border-accent"
            >
              <option value="">All projects</option>
              {projects.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Items grid */}
          {filtered.length === 0 ? (
            <div className="text-center py-20 text-muted">
              <div className="text-5xl mb-4">📚</div>
              <p className="font-medium text-text mb-1">No files yet</p>
              <p className="text-sm">Documents and images generated during your projects will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {filtered.map(item => (
                <div key={item.id} className="bg-surface border border-border rounded-xl p-4 hover:border-accent transition-colors">
                  <div className="text-3xl mb-3">{FILE_TYPE_ICONS[item.fileType] || '📁'}</div>
                  <p className="font-medium text-sm text-text truncate mb-1">{item.filename}</p>
                  <p className="text-xs text-muted mb-2">{item.projectName} · {item.phaseId}</p>
                  <p className="text-xs text-muted">{new Date(item.createdAt).toLocaleDateString()}</p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {item.keywords.slice(0, 3).map(kw => (
                      <span key={kw} className="text-xs bg-surface-2 border border-border px-1.5 py-0.5 rounded">{kw}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
