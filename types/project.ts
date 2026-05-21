export type QuestionType = 'text'|'textarea'|'select'|'multiselect'|'checkbox'|'scale'

export interface Question { id: string; type: QuestionType; label: string; options?: string[]; required?: boolean; help?: string }
export interface Block { id: string; title?: string; questions: Question[] }
export interface Questionnaire { blocks: Block[] }

export interface Project { id: string; name: string; createdAt: string; updatedAt: string; status: 'draft'|'active'|'complete'; questionnaire: Questionnaire }
