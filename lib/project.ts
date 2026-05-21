import type { Project, Phase, PhaseId } from '../types/project'

const PHASE_DEFS: Array<{ id: PhaseId; label: string }> = [
  { id: 'project-start', label: 'Project Start' },
  { id: 'kick-off',      label: 'Project Kick Off' },
  { id: 'project-plan',  label: 'Project Plan' },
  { id: 'understand',    label: 'Understand' },
  { id: 'define',        label: 'Define' },
  { id: 'ideation',      label: 'Ideation' },
  { id: 'design',        label: 'Design' },
  { id: 'testing',       label: 'Testing' },
  { id: 'complete',      label: 'Complete' },
]

let _counter = 1

export function getPhases(): Phase[] {
  return PHASE_DEFS.map((d, i) => ({ id: d.id, label: d.label, status: i === 0 ? 'active' : 'locked' }))
}

export function createProject(name?: string): Project {
  const id = `p-${Date.now()}`
  return {
    id,
    name: name || `Project ${_counter++}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'draft',
    questionnaire: { blocks: [] },
    phases: getPhases(),
    currentPhase: 'project-start',
  }
}
