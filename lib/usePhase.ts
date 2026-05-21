import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import type { Project, ChatEntry, PhaseId } from '../types/project'
import { getProject, listChatEntries, saveChatEntry, saveProject } from './storage'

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

  return { project, entries, loading, addEntry, completePhase, projectId }
}
