import type { Project, Phase, PhaseId } from '../types/project'

// Phases every project starts with — UX phases are added after the plan is generated
const INITIAL_PHASE_DEFS: Array<{ id: PhaseId; label: string }> = [
  { id: 'project-start', label: 'Project Start' },
  { id: 'kick-off',      label: 'Project Kick Off' },
  { id: 'project-plan',  label: 'Project Plan' },
]

// UX phases recommended after the project plan is generated
export type PlanTier = 'full' | 'focused' | 'minimal'

const UX_PHASE_DEFS: Array<{ id: PhaseId; label: string; tiers: PlanTier[] }> = [
  { id: 'understand', label: 'Understand', tiers: ['full', 'focused', 'minimal'] },
  { id: 'define',     label: 'Define',     tiers: ['full', 'focused'] },
  { id: 'ideation',   label: 'Ideation',   tiers: ['full', 'focused', 'minimal'] },
  { id: 'design',     label: 'Design',     tiers: ['full', 'focused', 'minimal'] },
  { id: 'testing',    label: 'Testing',    tiers: ['full', 'focused', 'minimal'] },
  { id: 'complete',   label: 'Complete',   tiers: ['full', 'focused', 'minimal'] },
]

/** Derive a plan tier from questionnaire answers (time + budget Likert 1–5) */
export function derivePlanTier(answers: Record<string, string | string[]>): PlanTier {
  const time   = parseInt(answers['project-duration'] as string || '3', 10)
  const budget = parseInt(answers['budget']           as string || '3', 10)
  const avg    = (time + budget) / 2
  if (avg >= 3.5) return 'full'
  if (avg >= 2)   return 'focused'
  return 'minimal'
}

/** Return the recommended UX phases for a given plan tier, all locked */
export function getRecommendedPhases(tier: PlanTier): Phase[] {
  return UX_PHASE_DEFS
    .filter(d => d.tiers.includes(tier))
    .map(d => ({ id: d.id, label: d.label, status: 'locked' as const }))
}

let _counter = 1

export function getPhases(): Phase[] {
  return INITIAL_PHASE_DEFS.map((d, i) => ({
    id: d.id, label: d.label, status: i === 0 ? 'active' : 'locked',
  }))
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
