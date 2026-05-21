export type QuestionType = 'text'|'textarea'|'select'|'multiselect'|'checkbox'|'scale'

export interface Question { id: string; type: QuestionType; label: string; options?: string[]; required?: boolean; help?: string }
export interface Block { id: string; title?: string; questions: Question[] }
export interface Questionnaire { blocks: Block[] }

export type PhaseId =
  | 'project-start'
  | 'kick-off'
  | 'project-plan'
  | 'understand'
  | 'define'
  | 'ideation'
  | 'design'
  | 'testing'
  | 'complete'

export type PhaseStatus = 'locked' | 'active' | 'done'

export interface Phase {
  id: PhaseId
  label: string
  status: PhaseStatus
}

export type ConfidenceLevel = 'low' | 'medium' | 'high'

export interface ChatEntry {
  id: string
  role: 'assistant' | 'user'
  heading?: string
  content: string
  confidence?: ConfidenceLevel
  isSuggestion?: boolean
  usedDocuments?: boolean
  isAdapted?: boolean
  actions?: string[]
  createdAt: string
}

export interface LibraryItem {
  id: string
  projectId: string
  projectName: string
  phaseId: PhaseId
  filename: string
  fileType: 'pdf' | 'png' | 'json'
  keywords: string[]
  createdAt: string
  url?: string
}

export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'active' | 'complete'
  questionnaire: Questionnaire
  phases: Phase[]
  currentPhase?: PhaseId
}

