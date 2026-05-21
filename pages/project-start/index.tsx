import React, { useState } from 'react'
import ProjectSidebar from '../../components/ProjectSidebar'
import QuestionnaireEditor from '../../components/QuestionnaireEditor'
import QuestionnaireViewer from '../../components/QuestionnaireViewer'
import type { Project, Questionnaire } from '../../types/project'
import { saveProject, listProjects } from '../../lib/storage'

export default function ProjectStart(){
  const [mode, setMode] = useState<'idle'|'editing'|'viewing'>('idle')
  const [raw, setRaw] = useState<string>('')
  const [project, setProject] = useState<Project | null>(null)

  async function createProject(){
    const id = `p-${Date.now()}`
    const p: Project = { id, name: `Project ${id}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'draft', questionnaire: { blocks: [] } }
    await saveProject(p)
    setProject(p)
    setRaw(JSON.stringify(p.questionnaire, null, 2))
    setMode('editing')
  }

  async function saveDraft(){
    if(!project) return
    let questionnaire: Questionnaire = { blocks: [] }
    try{ questionnaire = JSON.parse(raw) }
    catch(e){ /* keep empty */ }
    const updated: Project = { ...project, questionnaire, updatedAt: new Date().toISOString(), status: 'draft' }
    await saveProject(updated)
    setProject(updated)
    setMode('viewing')
  }

  return (
    <div className="flex min-h-screen">
      <ProjectSidebar />
      <main className="flex-1 p-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Project Start</h1>
          <div>
            <button onClick={createProject} className="mr-2 px-3 py-1 bg-green-600 text-white rounded">Create new project</button>
            <button onClick={()=>setMode('editing')} className="mr-2 px-3 py-1 bg-blue-600 text-white rounded">Edit</button>
            <button onClick={()=>setMode('viewing')} className="px-3 py-1 bg-gray-600 text-white rounded">View</button>
          </div>
        </div>

        <p className="mt-4">Start a new project or open recent ones.</p>

        <div className="mt-6">
          {mode === 'editing' && (
            <div>
              <h2 className="font-semibold">Questionnaire Editor</h2>
              <QuestionnaireEditor initialValue={raw} onChange={setRaw} />
              <div className="mt-2">
                <button onClick={saveDraft} className="px-3 py-1 bg-indigo-600 text-white rounded">Save Draft</button>
              </div>
            </div>
          )}

          {mode === 'viewing' && project && (
            <div>
              <h2 className="font-semibold">Questionnaire Viewer</h2>
              <QuestionnaireViewer questionnaire={project.questionnaire} />
            </div>
          )}

          {mode === 'idle' && (
            <div className="mt-6">No project open. Click "Create new project" to start.</div>
          )}
        </div>
      </main>
    </div>
  )
}
