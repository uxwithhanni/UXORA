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

export interface CheckboxItem {
  id: string
  label: string
  checked?: boolean
  required?: boolean
  description?: string
}

export interface CompetitorLink {
  name: string
  url: string
  description: string
}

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
  learnMoreActions?: string[]
  /** Third action row — shown between Learn More and Continue, labeled "Go deeper" */
  deeperActions?: string[]
  isOutcome?: boolean
  showQuestionnaire?: boolean
  showConceptQuestionnaire?: boolean
  showUsabilityQuestionnaire?: boolean
  showDesignQuestionnaire?: boolean
  /** When true, renders a Download as PNG button using html-to-image */
  isDesignSpec?: boolean
  /** Generated design images (from DALL-E) shown below proposal text */
  designImages?: Array<{ label: string; url: string }>
  /** Competitive analysis competitor list with clickable links */
  competitorLinks?: CompetitorLink[]
  /** Intro text shown above competitor list */
  competitorLinksIntro?: string
  /** Disclaimer note shown below competitor list */
  competitorLinksDisclaimer?: string
  /** Raw HTML content for PDF export (research reports) */
  researchContent?: string
  /** Label for the research PDF download button */
  researchLabel?: string
  /** Multiple downloadable artifacts for completion summary messages */
  summarySectionArtifacts?: Array<{
    heading: string
    researchContent: string
    researchLabel: string
  }>
  /** Inline notification shown between intro and body content (e.g. AI unavailable warning) */
  notice?: { type: 'warning' | 'info'; message: string }
  /** Shows an animated loading spinner while AI is generating */
  loadingSpinner?: boolean
  /** When set, renders a Download as PDF button after the message content */
  reportType?: 'research' | 'competitors'
  /** Interactive checkbox list (for template building in Define phase) */
  checkboxList?: CheckboxItem[]
  /** Label for the submit button of a checkbox list */
  checkboxAction?: string
  createdAt: string
}

export interface ConceptSheetTargetGroup {
  type: string
  description: string
}

export interface ConceptSheetAnswers {
  productName: string
  summary: string
  problems: string
  targetGroups: ConceptSheetTargetGroup[]
  needs: string[]
  painPoints: string[]
  goals: string
  coreBenefit: string
  betterThan: string
  firstContact: string
  primaryUseCases: string
  secondaryUseCases: string
  mainFunctions: string
  corporateObjectives: string
  kpis: string
  technicalDependencies: string
  assumptions: string
  risks: string
}

export interface DesignQuestionnaireAnswers {
  whatToDesign: string
  whoUsesIt: string
  problemsToSolve: string
  tasksInArea: string
  specificElements: string
  arrangementPreferences: string
  designRequirements: string
  proposalForm: string
  useStyleGuide: 'yes' | 'no' | ''
}

export interface UsabilityBlocks {
  // Generic building blocks
  preTesting: boolean
  taskScenarios: boolean
  thinkAloud: boolean
  openFeedback: boolean
  observationNotes: boolean
  // Standardized questionnaires (all optional for backward compat)
  sus: boolean
  nps: boolean
  postTaskRating: boolean  // SEQ post-task rating
  umuxLite?: boolean
  ueq?: boolean
  quis?: boolean
  pssuq?: boolean
  attrakDiff?: boolean
  suprQ?: boolean
  nasaTlx?: boolean
  csat?: boolean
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

export interface ResearchResults {
  research?: string       // Full markdown research report text
  competitors?: string    // Full markdown competitor analysis report text
  researchHtml?: string   // Printable HTML for research PDF
  competitorsHtml?: string // Printable HTML for competitor analysis PDF
  updatedAt?: string      // ISO 8601 timestamp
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
  researchResults?: ResearchResults
  showInNav?: boolean   // if false, hide from left-nav after completion (default = shown)
}

