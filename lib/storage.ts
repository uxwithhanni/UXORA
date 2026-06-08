import localforage from 'localforage'
import type { Project, Phase, ChatEntry, LibraryItem, PhaseId } from '../types/project'

localforage.config({ name: 'uxora' })

// --- Projects ---
export async function saveProject(project: Project): Promise<void> {
  await localforage.setItem(`project:${project.id}`, project)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('uxora:project-updated', { detail: { projectId: project.id } }))
  }
}
export async function getProject(id: string): Promise<Project | null> {
  return localforage.getItem<Project>(`project:${id}`)
}
export async function deleteProject(id: string): Promise<void> {
  // Remove project record
  await localforage.removeItem(`project:${id}`)
  // Remove all chat entries for this project
  const keys = await localforage.keys()
  for (const k of keys) {
    if (k.startsWith(`chat:${id}:`) || k === `questionnaire:${id}`) {
      await localforage.removeItem(k)
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('uxora:project-updated', { detail: { projectId: id } }))
  }
}
export async function listProjects(): Promise<Project[]> {
  const keys = await localforage.keys()
  const projects: Project[] = []
  for (const k of keys) {
    if (k.startsWith('project:')) {
      const p = await localforage.getItem<Project>(k)
      if (p) projects.push({ ...p, phases: p.phases ?? [] })
    }
  }
  return projects
}

// --- Phase Chat Entries ---
export async function saveChatEntry(projectId: string, phaseId: PhaseId, entry: ChatEntry): Promise<void> {
  const key = `chat:${projectId}:${phaseId}`
  const existing: ChatEntry[] = (await localforage.getItem<ChatEntry[]>(key)) || []
  const idx = existing.findIndex(e => e.id === entry.id)
  if (idx >= 0) existing[idx] = entry
  else existing.push(entry)
  await localforage.setItem(key, existing)
}
export async function listChatEntries(projectId: string, phaseId: PhaseId): Promise<ChatEntry[]> {
  const key = `chat:${projectId}:${phaseId}`
  return (await localforage.getItem<ChatEntry[]>(key)) || []
}
export async function clearChatEntries(projectId: string, phaseId: PhaseId): Promise<void> {
  await localforage.removeItem(`chat:${projectId}:${phaseId}`)
}

export async function appendPhasesToProject(projectId: string, newPhases: Phase[]): Promise<Project | null> {
  const project = await getProject(projectId)
  if (!project) return null
  const existingPhases = project.phases ?? []
  const existingIds = new Set(existingPhases.map(p => p.id))
  const toAdd = newPhases.filter(p => !existingIds.has(p.id))
  if (toAdd.length === 0) return project
  const updated: Project = {
    ...project,
    phases: [...existingPhases, ...toAdd],
    updatedAt: new Date().toISOString(),
  }
  await saveProject(updated)
  return updated
}

// --- Questionnaire answers ---
export async function saveQuestionnaire(projectId: string, answers: Record<string, string | string[]>): Promise<void> {
  await localforage.setItem(`questionnaire:${projectId}`, answers)
}
export async function getQuestionnaire(projectId: string): Promise<Record<string, string | string[]> | null> {
  return localforage.getItem<Record<string, string | string[]>>(`questionnaire:${projectId}`)
}

// --- Library ---
export async function saveLibraryItem(item: LibraryItem): Promise<void> {
  await localforage.setItem(`lib:${item.id}`, item)
}
export async function listLibraryItems(): Promise<LibraryItem[]> {
  const keys = await localforage.keys()
  const items: LibraryItem[] = []
  for (const k of keys) {
    if (k.startsWith('lib:')) {
      const item = await localforage.getItem<LibraryItem>(k)
      if (item) items.push(item)
    }
  }
  return items
}

/** Load chat entries for every phase of a project in one call. */
export async function listAllChatEntries(projectId: string): Promise<Record<string, ChatEntry[]>> {
  const keys = await localforage.keys()
  const result: Record<string, ChatEntry[]> = {}
  for (const k of keys) {
    if (k.startsWith(`chat:${projectId}:`)) {
      const phaseId = k.replace(`chat:${projectId}:`, '')
      const entries = await localforage.getItem<ChatEntry[]>(k)
      if (entries) result[phaseId] = entries
    }
  }
  return result
}

