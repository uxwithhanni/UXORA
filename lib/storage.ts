import localforage from 'localforage'
import type { Project, ChatEntry, LibraryItem, PhaseId } from '../types/project'

localforage.config({ name: 'uxora' })

// --- Projects ---
export async function saveProject(project: Project): Promise<void> {
  await localforage.setItem(`project:${project.id}`, project)
}
export async function getProject(id: string): Promise<Project | null> {
  return localforage.getItem<Project>(`project:${id}`)
}
export async function listProjects(): Promise<Project[]> {
  const keys = await localforage.keys()
  const projects: Project[] = []
  for (const k of keys) {
    if (k.startsWith('project:')) {
      const p = await localforage.getItem<Project>(k)
      if (p) projects.push(p)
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

