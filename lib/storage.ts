import localforage from 'localforage'
import type { Project } from '../types/project'

localforage.config({ name: 'uxora' })

export async function saveProject(project: Project){
  await localforage.setItem(`project:${project.id}`, project)
}
export async function getProject(id:string){
  return await localforage.getItem<Project>(`project:${id}`)
}
export async function listProjects(){
  const keys = await localforage.keys()
  const projects: Project[] = []
  for(const k of keys){ if(k.startsWith('project:')){ const p = await localforage.getItem<Project>(k); if(p) projects.push(p) } }
  return projects
}
