import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import type { Project, ChatEntry, Phase, PhaseId } from '../types/project'
import { getProject, listChatEntries, saveChatEntry, saveProject, appendPhasesToProject, clearChatEntries } from './storage'
import localforage from 'localforage'

export function usePhase(phaseId: PhaseId) {
  const router = useRouter()
  const projectId = router.query.projectId as string
  const [project, setProject] = useState<Project | null>(null)
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!projectId) return
    Promise.all([getProject(projectId), listChatEntries(projectId, phaseId)]).then(([p, es]) => {
      setProject(p)
      setEntries(es)
      setLoading(false)
    })
  }, [projectId, phaseId])

  const addEntry = useCallback(async (entry: Omit<ChatEntry, 'id' | 'createdAt'>) => {
    if (!projectId) return
    const full: ChatEntry = { ...entry, id: `e-${Date.now()}-${Math.random().toString(36).slice(2)}`, createdAt: new Date().toISOString() }
    await saveChatEntry(projectId, phaseId, full)
    setEntries(prev => [...prev, full])
    return full
  }, [projectId, phaseId])

  const updateEntry = useCallback(async (id: string, patch: Partial<Omit<ChatEntry, 'id' | 'createdAt'>>) => {
    if (!projectId) return
    const key = `chat:${projectId}:${phaseId}`
    const existing: ChatEntry[] = (await localforage.getItem<ChatEntry[]>(key)) || []
    const idx = existing.findIndex(e => e.id === id)
    if (idx < 0) return
    const updated = { ...existing[idx], ...patch }
    existing[idx] = updated
    await localforage.setItem(key, existing)
    setEntries(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e))
  }, [projectId, phaseId])

  const replaceEntries = useCallback(async (newEntries: Omit<ChatEntry, 'id' | 'createdAt'>[]) => {
    if (!projectId) return
    await clearChatEntries(projectId, phaseId)
    const full: ChatEntry[] = newEntries.map(e => ({
      ...e,
      id: `e-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      createdAt: new Date().toISOString(),
    }))
    for (const e of full) await saveChatEntry(projectId, phaseId, e)
    setEntries(full)
  }, [projectId, phaseId])

  const resetEntries = useCallback(async () => {
    if (!projectId) return
    await clearChatEntries(projectId, phaseId)
    setEntries([])
  }, [projectId, phaseId])

  const appendPhases = useCallback(async (phases: Phase[]) => {
    if (!projectId) return
    const updated = await appendPhasesToProject(projectId, phases)
    if (updated) setProject(updated)
  }, [projectId])

  const completePhase = useCallback(async (nextPhase?: PhaseId) => {
    if (!project) return
    const updated: Project = {
      ...project,
      updatedAt: new Date().toISOString(),
      phases: project.phases.map(ph =>
        ph.id === phaseId ? { ...ph, status: 'done' }
          : ph.id === nextPhase ? { ...ph, status: 'active' }
          : ph
      ),
      currentPhase: nextPhase || phaseId,
    }
    await saveProject(updated)
    setProject(updated)
    if (nextPhase) router.push(`/${projectId}/${nextPhase}`)
  }, [project, phaseId, projectId, router])

  return { project, entries, loading, addEntry, updateEntry, replaceEntries, resetEntries, completePhase, appendPhases, projectId }
}
