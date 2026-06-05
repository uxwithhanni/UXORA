import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import type { Project, ChatEntry, Phase, PhaseId } from '../types/project'
import { getProject, listChatEntries, saveChatEntry, saveProject, appendPhasesToProject, clearChatEntries } from './storage'
import { getRecommendedPhases } from './project'
import localforage from 'localforage'

/** UX phases that every plan should have once the user is inside one of them */
const ALL_UX_PHASES = getRecommendedPhases('full')
const UX_PHASE_IDS = new Set(ALL_UX_PHASES.map(p => p.id))
const UX_PHASE_ORDER = ALL_UX_PHASES.map(p => p.id)

/**
 * If the project is missing UX phases (corrupted by old stale-closure bug),
 * restore them with inferred statuses: phases before current → done, current → active, rest → locked.
 */
async function repairPhasesIfNeeded(project: Project, currentPhaseId: PhaseId): Promise<Project> {
  if (!UX_PHASE_IDS.has(currentPhaseId)) return project

  const existingIds = new Set(project.phases.map(p => p.id))
  const missingPhases = ALL_UX_PHASES.filter(p => !existingIds.has(p.id))
  if (missingPhases.length === 0) return project

  const currentIndex = UX_PHASE_ORDER.indexOf(currentPhaseId)

  const repairedPhases: Phase[] = [
    ...project.phases,
    ...missingPhases.map(p => {
      const idx = UX_PHASE_ORDER.indexOf(p.id)
      const status: Phase['status'] =
        idx < currentIndex ? 'done' :
        idx === currentIndex ? 'active' :
        'locked'
      return { ...p, status }
    }),
  ]
  const repaired: Project = {
    ...project,
    phases: repairedPhases,
    currentPhase: currentPhaseId,
    updatedAt: new Date().toISOString(),
  }
  await saveProject(repaired)
  return repaired
}

export function usePhase(phaseId: PhaseId) {
  const router = useRouter()
  const projectId = router.query.projectId as string
  const [project, setProject] = useState<Project | null>(null)
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!projectId) return
    Promise.all([getProject(projectId), listChatEntries(projectId, phaseId)]).then(async ([p, es]) => {
      if (p) {
        const repaired = await repairPhasesIfNeeded(p, phaseId)
        setProject(repaired)
      } else {
        setProject(null)
      }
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
    if (!projectId) return
    // Always read fresh from storage to avoid stale-closure overwrite
    const fresh = await getProject(projectId)
    if (!fresh) return

    // Build updated phases: mark current as done, next as active
    // If nextPhase is missing from the phases array, add it from ALL_UX_PHASES
    const hasNextPhase = !nextPhase || fresh.phases.some(p => p.id === nextPhase)
    const extraPhase: Phase | undefined = !hasNextPhase && nextPhase
      ? ALL_UX_PHASES.find(p => p.id === nextPhase) ?? { id: nextPhase, label: nextPhase, status: 'active' as const }
      : undefined

    const updated: Project = {
      ...fresh,
      updatedAt: new Date().toISOString(),
      phases: [
        ...fresh.phases.map(ph =>
          ph.id === phaseId ? { ...ph, status: 'done' as const }
            : ph.id === nextPhase ? { ...ph, status: 'active' as const }
            : ph
        ),
        ...(extraPhase ? [{ ...extraPhase, status: 'active' as const }] : []),
      ],
      currentPhase: nextPhase || phaseId,
    }
    await saveProject(updated)
    setProject(updated)
    if (nextPhase) router.push(`/${projectId}/${nextPhase}`)
  }, [phaseId, projectId, router])

  return { project, entries, loading, addEntry, updateEntry, replaceEntries, resetEntries, completePhase, appendPhases, projectId }
}
