import React, { useEffect, useMemo, useRef, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'
import { readApiError } from '../../lib/apiError'
import { generatePersonaPptx, generateUserJourneyPptx, generateCustomerJourneyMapPptx } from '../../lib/exportPptx'
import type { CheckboxItem, PhaseId } from '../../types/project'
import type { DefineRequestType, DefineResponse } from '../api/define'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'

const CONTENT_VERSION_DATE = '2026-06-04T00:00:00.000Z'

type PendingAction = DefineRequestType | null
type TemplateType = Extract<DefineRequestType, 'personas' | 'user-journeys' | 'customer-journey-maps'> | null

const INITIAL_METHODS: CheckboxItem[] = [
  { id: 'persona', label: 'Persona', checked: true, required: false },
  { id: 'problem-statement', label: 'Problem Statement', checked: true, required: false },
  { id: 'pov-statement', label: 'POV Statement', checked: false, required: false },
  { id: 'user-story', label: 'User Story', checked: true, required: false },
  { id: 'job-to-be-done', label: 'Job-to-be-done', checked: false, required: false },
  { id: 'storyboard', label: 'Storyboard', checked: false, required: false },
  { id: 'customer-journey-map', label: 'Customer Journey Map', checked: false, required: false },
  { id: 'empathy-map', label: 'Empathy Map', checked: false, required: false },
  { id: 'affinity-map', label: 'Affinity Map', checked: false, required: false },
]

const PERSONA_FIELDS: CheckboxItem[] = [
  { id: 'image', label: 'Image', checked: true, required: true },
  { id: 'basic-data', label: 'Basic data', checked: true, required: true },
  { id: 'demographic-data', label: 'Demographic data', checked: true, required: true },
  { id: 'user-context', label: 'User context (e.g. devices used, usage scenarios, technical requirements)', checked: false },
  { id: 'goals-needs', label: 'Goals and Needs', checked: true, required: true },
  { id: 'pain-points', label: 'Pain Points & Challenges', checked: true, required: true },
  { id: 'motivation', label: 'Motivation & point of view', checked: false },
  { id: 'behavior', label: 'Behavior & Usage Patterns (e.g. Frequency, Typical Tasks)', checked: false },
  { id: 'quote', label: 'Quote or Motto', checked: false },
]

const USER_JOURNEY_FIELDS: CheckboxItem[] = [
  { id: 'phases', label: 'Phases', checked: true, required: true },
  { id: 'touchpoints', label: 'Touchpoints', checked: true, required: true },
  { id: 'channels', label: 'Channels and platforms (for each Phase)', checked: true, required: true },
  { id: 'emotions', label: 'Emotions & Thoughts (for each Phase)', checked: true, required: true },
  { id: 'duration', label: 'Duration (for each Phase)', checked: false },
]

const CUSTOMER_JOURNEY_FIELDS: CheckboxItem[] = [
  { id: 'phases', label: 'Phases', checked: true, required: true },
  { id: 'touchpoints', label: 'Touchpoints', checked: true, required: true },
  { id: 'channels', label: 'Channels and platforms (for each Phase)', checked: true, required: true },
  { id: 'emotions-thoughts', label: 'Emotions & thoughts (for each Phase)', checked: true, required: true },
  { id: 'duration', label: 'Duration (for each Phase)', checked: false },
  { id: 'stakeholder', label: 'Stakeholder & responsible persona', checked: false },
  { id: 'pain-points', label: 'Pain points (for each Phase)', checked: true, required: true },
]

function getDefaultSelectedFields(items: CheckboxItem[]): string[] {
  return items.filter(item => item.required || item.checked).map(item => item.id)
}

export function getSelectedMethodActions(selectedIds: string[]): string[] {
  const actions: string[] = []
  if (selectedIds.includes('persona')) actions.push('Create persona template')
  if (selectedIds.includes('customer-journey-map')) actions.push('Create Customer Journey Map template')
  if (selectedIds.includes('user-story')) actions.push('Generate user stories')
  if (selectedIds.includes('problem-statement')) actions.push('Generate problem statements')
  if (!actions.includes('Complete Define')) actions.push('Complete Define')
  return actions
}

export function getNextActions(type: string): string[] {
  switch (type) {
    case 'personas':
      return ['Create User Journey template', 'Generate user stories', 'Generate problem statements', 'Complete Define']
    case 'user-journeys':
      return ['Create Customer Journey Map template', 'Generate user stories', 'Generate problem statements', 'Complete Define']
    case 'customer-journey-maps':
      return ['Generate user stories', 'Generate problem statements', 'Complete Define']
    case 'user-stories':
      return ['Generate problem statements', 'Complete Define']
    case 'problem-statements':
      return ['Complete Define']
    default:
      return ['Complete Define']
  }
}

export default function DefinePage() {
  const { project, entries, loading, addEntry, replaceEntries, completePhase, projectId } = usePhase('define')
  const initialized = useRef(false)
  const completionPosted = useRef(false)
  const [thinking, setThinking] = useState(false)
  const [pendingAction, setPendingAction] = useState<PendingAction>(null)
  const [selectedFields, setSelectedFields] = useState<string[]>(getDefaultSelectedFields(INITIAL_METHODS))
  const [templateType, setTemplateType] = useState<TemplateType>(null)

  const projectContext = useMemo(() => {
    const parts: string[] = []
    if (project?.name) parts.push(`Project: ${project.name}`)
    if (project?.researchResults?.research) {
      parts.push(`[Research Context — use as background]\n${project.researchResults.research}`)
    }
    if (project?.researchResults?.competitors) {
      parts.push(`[Competitor Analysis Context — use as background]\n${project.researchResults.competitors}`)
    }
    parts.push(...entries.slice(-8).map(entry =>
      `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.heading ? `${entry.heading}\n` : ''}${entry.content}`
    ))
    return parts.filter(Boolean).join('\n\n')
  }, [entries, project?.name, project?.researchResults])

  const hasSubstantialContext = useMemo(() => {
    const researchLen = (project?.researchResults?.research?.length ?? 0) +
      (project?.researchResults?.competitors?.length ?? 0)
    const outcomeEntries = entries.filter(e => e.isOutcome && e.content.length > 50)
    return researchLen > 200 || outcomeEntries.length >= 1
  }, [entries, project?.researchResults])

  async function callDefineAPI(type: DefineRequestType, userInput: string, files: File[] = [], fields: string[] = selectedFields) {
    setThinking(true)
    // Strip control characters that break JSON serialization (e.g. from pasted research text)
    const safeContext = projectContext.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
    try {
      const res = await fetch('/api/define', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          userInput,
          selectedFields: fields,
          uploadedFiles: files.map(f => f.name),
          projectContext: safeContext,
        }),
      })
      if (!res.ok) {
        const msg = await readApiError(res)
        await addEntry({ role: 'assistant', heading: '⚠️ Error', content: msg, actions: ['Complete Define'] })
        return
      }
      const data: DefineResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        researchContent: data.htmlContent,
        researchLabel: `Download ${type.replace(/-/g, ' ')}`,
        isOutcome: true,
        actions: getNextActions(type),
      })
      if (data.documents?.length) {
        for (const doc of data.documents) {
          await addEntry({
            role: 'assistant',
            heading: '',
            content: '',
            researchContent: doc.htmlContent,
            researchLabel: doc.filename,
            actions: [],
          })
        }
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the define service.\n\nTechnical detail: ${msg}`, actions: ['Complete Define'] })
    } finally {
      setThinking(false)
    }
  }

  async function askAI(userText: string) {
    setThinking(true)
    try {
      const history: APIChatMessage[] = entries.slice(-12).map(entry => ({
        role: entry.role as 'user' | 'assistant',
        content: entry.heading ? `${entry.heading}\n${entry.content}` : entry.content,
      }))
      history.push({ role: 'user', content: userText })
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, phase: 'define', phaseLabel: 'Define' }),
      })
      if (!res.ok) {
        const msg = await readApiError(res)
        await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'] })
        return
      }
      const data: ChatResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        actions: data.actions?.length ? data.actions : ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
        isOutcome: true,
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the AI service.\n\nTechnical detail: ${msg}\n\nCheck your API key in \`.env.local\`.`, actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'] })
    } finally {
      setThinking(false)
    }
  }

  useEffect(() => {
    if (loading || !projectId) return

    const phase = project?.phases.find(p => p.id === 'define')
    if (phase?.status === 'done') {
      // Phase already done — summary is the last chat entry; just prevent re-init
      initialized.current = true
      completionPosted.current = true
      return
    }

    if (initialized.current) return
    initialized.current = true

    const isStale = entries.length > 0 && entries.every(entry => entry.createdAt < CONTENT_VERSION_DATE)
    const needsInit = isStale || entries.length === 0
    if (!needsInit) return

    replaceEntries([
      {
        role: 'assistant',
        heading: '🎯 Define',
        content: `Once you've gathered all the relevant information, your goals should be clearly defined. This will help you later to place features more effectively within the product. It ensures that your product delivers real value and that features can be prioritised around genuine user needs.

**🎯 Outcomes**
• User stories maintain user context
• Identify problems
• Understand cost and risk factors
• Identify opportunities

[ADAPTED_BANNER]

**⭐ Recommended methods**
• Persona
• Problem Statement
• Plan
• User Story
• Job-to-be-done
• Storyboard
• Customer Journey Map
• Empathy Map

Do you want me to go into specific methods? No problem, I am happy to help you use methods purposefully and implement them.`,
        learnMoreActions: ['Persona', 'Problem Statement', 'POV Statement', 'User Story', 'Job-to-be-done', 'Storyboard', 'Customer Journey Map', 'Empathy Map', 'Affinity Map'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      },
    ]).catch(console.error)
  }, [entries, loading, project, projectId, replaceEntries])

  async function handleCheckboxContinue(selectedIds: string[]) {
    setSelectedFields(selectedIds)
    await addEntry({ role: 'user', content: `Selected: ${selectedIds.join(', ')}` })
    await addEntry({
      role: 'assistant',
      heading: '✅ Methods selected',
      content: `Great choices! Let's work through each. Where would you like to start?`,
      actions: getSelectedMethodActions(selectedIds),
    })
  }

  async function handleFillTemplate(selectedIds: string[]) {
    const fields = selectedIds.length > 0 ? selectedIds : selectedFields
    setSelectedFields(fields)
    await addEntry({ role: 'user', content: 'Fill template with your information' })

    if (templateType === 'personas') {
      setPendingAction('personas')
      await addEntry({
        role: 'assistant',
        heading: '🧠 Persona input',
        content: `Got it! 🏁 To create personalised personas for you, I need a few details. Please describe:
• Your target user groups (demographics, roles)
• Key insights from your user research or interviews
• Main pain points and goals you discovered
You can also upload interview notes, survey results, or other research documents.`,
        actions: [],
      })
      return
    }

    if (templateType === 'user-journeys') {
      setPendingAction('user-journeys')
      await addEntry({
        role: 'assistant',
        heading: '🗺️ User journey input',
        content: `Great! Please share the scenario you want to map, the user groups involved, key steps, touchpoints, emotions, and any research notes you already have. You can also upload journey notes or interview files.`,
        actions: [],
      })
      return
    }

    if (templateType === 'customer-journey-maps') {
      setPendingAction('customer-journey-maps')
      await addEntry({
        role: 'assistant',
        heading: '🧭 Customer journey map input',
        content: `Perfect. Please describe the customer lifecycle, major touchpoints, channels, stakeholder roles, pain points, and any supporting research. You can also upload interview notes or workshop outputs.`,
        actions: [],
      })
    }
  }

  async function handleGenerateTemplate(selectedIds: string[]) {
    const fields = selectedIds.length > 0 ? selectedIds : selectedFields
    setSelectedFields(fields)
    await addEntry({ role: 'user', content: 'Generate template' })

    if (templateType === 'personas') {
      generatePersonaPptx(fields)
      await addEntry({
        role: 'assistant',
        heading: '👤 Persona Template downloaded',
        content: `Your persona template has been downloaded as **Persona_Template.pptx** (landscape format).\n\nOpen it in PowerPoint, Keynote, or Google Slides to fill in the persona details. Each slide represents one persona — add your own photo and content.\n\nIf you'd like pre-filled personas generated from your research, use "Fill template with your information" instead.`,
        actions: getNextActions('personas'),
        isOutcome: true,
        researchLabel: 'Persona_Template.pptx',
      })
    } else if (templateType === 'user-journeys') {
      generateUserJourneyPptx(fields)
      await addEntry({
        role: 'assistant',
        heading: '🗺️ User Journey Template downloaded',
        content: `Your user journey template has been downloaded as **UserJourney_Template.pptx** (landscape format).\n\nEach slide represents one user journey. Fill in the phases, touchpoints, channels, and emotions for each column.`,
        actions: getNextActions('user-journeys'),
        isOutcome: true,
        researchLabel: 'UserJourney_Template.pptx',
      })
    } else if (templateType === 'customer-journey-maps') {
      generateCustomerJourneyMapPptx(fields)
      await addEntry({
        role: 'assistant',
        heading: '🧭 Customer Journey Map Template downloaded',
        content: `Your customer journey map template has been downloaded as **CustomerJourneyMap_Template.pptx** (landscape format).\n\nFill in each phase column with the relevant touchpoints, emotions, pain points, and stakeholder information.`,
        actions: getNextActions('customer-journey-maps'),
        isOutcome: true,
        researchLabel: 'CustomerJourneyMap_Template.pptx',
      })
    }
  }

  async function handleAction(action: string, files: File[] = []) {
    if (action.startsWith('__checkbox:')) {
      const parts = action.split(':')
      const checkboxAction = parts[1]
      const selectedIds = parts[2] ? parts[2].split(',').filter(Boolean) : []
      if (checkboxAction === 'Continue') {
        await handleCheckboxContinue(selectedIds)
      } else if (checkboxAction === 'Fill template with your information') {
        await handleFillTemplate(selectedIds)
      } else if (checkboxAction === 'Generate template') {
        await handleGenerateTemplate(selectedIds)
      }
      return
    }

    // Navigation actions should NEVER be intercepted by a pending AI action
    if (action === 'Complete Define' || /^Start .+ Phase$/.test(action) || action === '__repeat__' || action === 'Repeat') {
      setPendingAction(null)
    } else if (pendingAction) {
      const currentPending = pendingAction
      setPendingAction(null)
      const content = files.length > 0 ? `${action}${action ? '\n' : ''}Uploaded: ${files.map(file => file.name).join(', ')}` : action
      await addEntry({ role: 'user', content })
      await callDefineAPI(currentPending, action, files)
      return
    }

    if (action === '__repeat__' || action === 'Repeat') {
      return
    }

    if (action === 'Fill template with your information') {
      await handleFillTemplate([])
      return
    }

    if (action === 'Generate template') {
      await handleGenerateTemplate([])
      return
    }

    await addEntry({ role: 'user', content: action })

    if (action === 'Create persona template') {
      setTemplateType('personas')
      setSelectedFields(getDefaultSelectedFields(PERSONA_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '👤 Create Persona Template',
        content: `A persona is a fictional representation of a user group, built from real research. Select the fields you want to include in your template:

💡 **Tip:** Give your persona a memorable name that reflects their role, e.g. "Emily Strawberry".

**Fictional user**
A persona represents a user group — make sure the fictional character doesn't resemble a specific real user too closely.`,
        checkboxList: PERSONA_FIELDS,
        checkboxAction: 'Generate template',
        actions: ['Fill template with your information'],
      })
    } else if (action === 'Create User Journey template') {
      setTemplateType('user-journeys')
      setSelectedFields(getDefaultSelectedFields(USER_JOURNEY_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '🗺️ Create User Journey Template',
        content: `A user journey shows the steps a user takes to achieve a goal — including what they do, think, and feel at each stage.\n\nSelect the fields you want to include in your template:`,
        checkboxList: USER_JOURNEY_FIELDS,
        checkboxAction: 'Generate template',
        actions: ['Fill template with your information'],
      })
    } else if (action === 'Create Customer Journey Map template') {
      setTemplateType('customer-journey-maps')
      setSelectedFields(getDefaultSelectedFields(CUSTOMER_JOURNEY_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '🧭 Create Customer Journey Map Template',
        content: `A customer journey map shows the full experience across all touchpoints, channels, and stakeholders.\n\nSelect the fields you want to include in your template:`,
        checkboxList: CUSTOMER_JOURNEY_FIELDS,
        checkboxAction: 'Generate template',
        actions: ['Fill template with your information'],
      })
    } else if (action === 'Generate user stories') {
      setPendingAction('user-stories')
      if (hasSubstantialContext) {
        await addEntry({
          role: 'assistant',
          heading: '📖 Generate User Stories',
          content: `I can see you already have research and context available for this project.\n\n**Would you like me to generate user stories from the collected input?**\n\nOr you can add more information below — upload files, paste research data, or describe your users.`,
          actions: ['Generate from existing input', 'Add more information first'],
        })
      } else {
        await addEntry({
          role: 'assistant',
          heading: '📖 Generate User Stories',
          content: `Let's start! 🏁\n\nUser stories are a precise description of a feature from a user's perspective. They help you highlight the added value of features, ensuring your product provides real benefits for your users.\n\n**Bring your product to the next level**\n1. Upload results from your surveys and interviews here, or describe processes in bullet points.\n   Use graphic representations like user journeys or Customer Journey Maps for the best results.\n2. Add user groups to your information to get tailored user stories.`,
          actions: [],
        })
      }
    } else if (action === 'Generate from existing input' && pendingAction === 'user-stories') {
      await addEntry({ role: 'user', content: 'Generate from existing input' })
      await callDefineAPI('user-stories', 'Generate user stories from the existing project context', [])
    } else if (action === 'Generate from existing input' && pendingAction === 'problem-statements') {
      await addEntry({ role: 'user', content: 'Generate from existing input' })
      await callDefineAPI('problem-statements', 'Generate problem statements from the existing project context', [])
    } else if (action === 'Add more information first') {
      // just leave the chat input open for user to type
    } else if (action === 'Generate problem statements') {
      setPendingAction('problem-statements')
      if (hasSubstantialContext) {
        await addEntry({
          role: 'assistant',
          heading: '❗ Generate Problem Statements',
          content: `I can see you already have research and context available for this project.\n\n**Would you like me to generate problem statements from the collected input?**\n\nOr you can add more information below — upload files, paste research data, or describe key pain points.`,
          actions: ['Generate from existing input', 'Add more information first'],
        })
      } else {
        await addEntry({
          role: 'assistant',
          heading: '❗ Generate Problem Statements',
          content: `Let's go! 🏁\n\nProblem statements help you to design your product more purposefully. To do this for your product, I need more information from your research and interviews.\n\n1. Upload results from your surveys and interviews here.\n2. Add the biggest pain points or user groups.\n3. Add formatted user stories to get the best result.`,
          actions: [],
        })
      }
    } else if (action === 'Generate POV statements') {
      setPendingAction('pov-statements')
      if (hasSubstantialContext) {
        await addEntry({
          role: 'assistant',
          heading: '💡 Generate POV Statements',
          content: `I can see you already have research and context available for this project.\n\n**Would you like me to generate Point of View statements from the collected input?**\n\nPOV statements follow the format: *[User] needs [need] because [insight].*\n\nOr you can add more information below before generating.`,
          actions: ['Generate from existing input', 'Add more information first'],
        })
      } else {
        await addEntry({
          role: 'assistant',
          heading: '💡 Generate POV Statements',
          content: `Let's go! 🏁\n\nA Point of View statement combines a specific user, their need, and a key insight.\n\n**Format:** *[User] needs [need] because [insight].*\n\nUpload your research notes or describe your users' key challenges — I'll turn them into focused POV statements.`,
          actions: [],
        })
      }
    } else if (action === 'Generate from existing input' && pendingAction === 'pov-statements') {
      await addEntry({ role: 'user', content: 'Generate from existing input' })
      await callDefineAPI('pov-statements', 'Generate POV statements from the existing project context', [])
    } else if (action === 'Complete Define') {
      if (completionPosted.current) return
      completionPosted.current = true

      // Determine the next phase
      const phaseOrder = project?.phases ?? []
      const defineIdx = phaseOrder.findIndex(p => p.id === 'define')
      const next = defineIdx >= 0 ? phaseOrder.slice(defineIdx + 1).find(p => p.status !== 'done') : undefined
      const nextLabel = next?.label ?? 'Ideation'

      // Build rich summary with specific artifact types
      const allArtifacts = entries.filter(e => e.researchContent && e.researchLabel)
      const personaTemplate = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
      const personas = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && !e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
      const userStories = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('user stor') || e.heading?.toLowerCase().includes('user stor')).slice(-1)[0]
      const problemStatement = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('problem') || e.heading?.toLowerCase().includes('problem statement')).slice(-1)[0]
      const povStatement = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('pov') || e.heading?.toLowerCase().includes('pov')).slice(-1)[0]

      const artifacts = [personaTemplate, personas, userStories, problemStatement, povStatement].filter((x): x is NonNullable<typeof x> => !!x)

      const summaryLines: string[] = [
        `Great work! You have now defined who your users are, what problems they face, and what your product needs to solve.`,
        ``,
      ]
      if (artifacts.length > 0) {
        summaryLines.push(`**📎 Created in this phase**`)
        artifacts.forEach(e => summaryLines.push(`• 📄 ${e.researchLabel ?? e.heading}`))
        summaryLines.push(``)
      }
      summaryLines.push(`Ready to move on? Let's start ideating solutions.`)

      const summaryArtifacts = artifacts.filter(e => e.researchContent).map(e => ({
        heading: e.heading ?? e.researchLabel ?? 'File',
        researchContent: e.researchContent!,
        researchLabel: e.researchLabel ?? 'file.pdf',
      }))

      await addEntry({
        role: 'assistant',
        heading: '🎯 Define — complete',
        content: summaryLines.join('\n'),
        isOutcome: true,
        summarySectionArtifacts: summaryArtifacts.length > 0 ? summaryArtifacts : undefined,
        actions: [`Start ${nextLabel} Phase`],
      })
      completePhase().catch(console.error)

    } else if (/^Start .+ Phase$/.test(action)) {
      // "Start Ideation Phase", "Start Design Phase", etc.
      const phaseLabel = action.replace('Start ', '').replace(' Phase', '').toLowerCase() as PhaseId
      await completePhase(phaseLabel)

    // ─── Method deep-dive handlers ───────────────────────────────────────────

    } else if (action === 'Persona') {
      await addEntry({
        role: 'assistant',
        heading: '👤 Persona',
        content: `A persona is a fictional but research-based representation of a key user group. It helps your team make design decisions that are grounded in real user needs rather than assumptions.\n\n**What a good persona includes**\n• Name, photo placeholder, age, role, background\n• Goals and motivations\n• Pain points and frustrations\n• Behavioral patterns and tech savviness\n• A representative quote\n\n💡 **2–4 personas** are usually enough to cover your main user groups. More dilutes focus and makes prioritisation harder.`,
        learnMoreActions: ['Problem Statement', 'POV Statement', 'User Story', 'Job-to-be-done', 'Storyboard', 'Customer Journey Map', 'Empathy Map', 'Affinity Map'],
        deeperActions: ['Walk me through how to create a persona step-by-step', 'Show me a real persona example'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Walk me through how to create a persona step-by-step') {
      await addEntry({
        role: 'assistant',
        heading: '🪜 How to create a persona — step by step',
        content: `**Step 1: Gather your research data**\nCollect all your interview notes, survey results, and observations. Look for recurring themes, frustrations, goals, and behaviours.\n\n**Step 2: Identify patterns and group users**\nCluster users who share similar goals or behaviours. Each cluster becomes a candidate persona.\n\n**Step 3: Choose 2–4 representative clusters**\nFocus on the groups that will use your product most, or have the most distinct needs.\n\n**Step 4: Fill in the persona template**\nFor each cluster:\n• Give them a realistic name and a photo placeholder\n• Write a short bio (1–2 sentences)\n• List their top 2–3 goals\n• List their top 2–3 pain points\n• Add one direct quote that captures their mindset\n\n**Step 5: Validate with the team**\nShare personas with stakeholders. Adjust if something feels off or missing.\n\n**Step 6: Use them in decisions**\nWhen designing a feature, ask: "Would Emily use this? Would it solve her pain point?"`,
        isOutcome: true,
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Show me a real persona example') {
      await addEntry({
        role: 'assistant',
        heading: '👤 Example persona — "Emily Müller"',
        content: `**Emily Müller** — Product Manager, 34\n\n> *"I need tools that help me communicate decisions clearly to my team without spending hours on documentation."*\n\n**Background**\nEmily works at a mid-sized SaaS company. She manages a cross-functional product team of 8 and reports directly to the CPO. She has 6 years of experience in product management.\n\n**Goals**\n• Align stakeholders quickly on product direction\n• Keep the team unblocked and focused\n• Deliver features that users actually ask for\n\n**Pain points**\n• Too many meetings that could be async\n• Hard to track decisions and their rationale over time\n• Research insights get lost before they reach the team\n\n**Behaviour**\n• Checks Slack and Notion first thing every morning\n• Prefers written summaries over long presentations\n• Uses sticky notes and Miro for workshops`,
        isOutcome: true,
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Problem Statement') {
      await addEntry({
        role: 'assistant',
        heading: '❗ Problem Statement',
        content: `A problem statement describes a specific challenge your user faces — clearly, concisely, and without jumping to a solution.\n\n**Why it matters**\nA well-framed problem statement keeps the whole team solving the right thing. It prevents scope creep and surfaces the real opportunity.\n\n**The classic formula**\n> *[User] needs a way to [do something] because [insight/reason].*\n\n**Example**\n> *Busy professionals need a way to capture meeting decisions in real time because they forget critical context by the time they sit down to document it.*\n\n**What makes a good problem statement**\n• Focuses on the user, not the product\n• Describes the situation, not the solution\n• Specific enough to guide design decisions`,
        learnMoreActions: ['Persona', 'POV Statement', 'User Story', 'Job-to-be-done', 'Customer Journey Map', 'Empathy Map'],
        deeperActions: ['Draft a problem statement'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Draft a problem statement') {
      await addEntry({ role: 'user', content: 'Draft a problem statement' })
      await callDefineAPI('problem-statements', 'Draft one focused problem statement based on the project context and research', [])

    } else if (action === 'POV Statement') {
      await addEntry({
        role: 'assistant',
        heading: '💡 POV Statement',
        content: `A Point of View (POV) statement combines a specific user, their need, and a key insight into a single actionable sentence.\n\n**The formula**\n> *[User] needs [need] because [insight].*\n\n**Example**\n> *An overwhelmed first-time manager needs a way to give structured feedback because she is afraid of saying the wrong thing and damaging trust.*\n\n**Difference from a problem statement**\nA POV is more personal — it names a specific user archetype and links the need to a human insight, not just a functional gap. Use it when you want to keep empathy at the center of your design decisions.`,
        learnMoreActions: ['Persona', 'Problem Statement', 'User Story', 'Job-to-be-done', 'Empathy Map'],
        deeperActions: ['Generate problem statements'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'User Story') {
      await addEntry({
        role: 'assistant',
        heading: '📖 User Story',
        content: `A user story describes a feature from the user's perspective — short, simple, and focused on value.\n\n**The classic format**\n> *As a [type of user], I want [action/goal], so that [benefit].*\n\n**Example**\n> *As a project manager, I want to assign tasks directly from meeting notes, so that action items don't get lost.*\n\n**Writing tips**\n• One story = one user need\n• Keep it small enough to complete in one sprint\n• The "so that" part is the most important — it forces you to justify the value\n• Add acceptance criteria to make it testable\n\n**Good user stories follow INVEST**\nIndependent · Negotiable · Valuable · Estimable · Small · Testable`,
        learnMoreActions: ['Persona', 'Problem Statement', 'POV Statement', 'Job-to-be-done', 'Storyboard'],
        deeperActions: ['Generate user stories'],
        actions: ['Create persona template', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Job-to-be-done') {
      await addEntry({
        role: 'assistant',
        heading: '🔧 Job-to-be-done',
        content: `The Jobs-to-be-done (JTBD) framework focuses on the underlying motivation behind why someone uses a product — the "job" they are hiring it to do.\n\n**Core idea**\nPeople don't buy products; they hire them to make progress in their lives.\n\n**The formula**\n> *When [situation], I want to [motivation], so I can [outcome].*\n\n**Example**\n> *When I have a lot of unread emails first thing in the morning, I want to quickly understand which ones need action today, so I can focus on what actually matters.*\n\n**Why it's powerful**\nJTBD cuts through feature-level thinking. It reveals the emotional and social dimensions of the problem, not just the functional ones.`,
        learnMoreActions: ['Persona', 'Problem Statement', 'User Story', 'Storyboard', 'Empathy Map'],
        deeperActions: ['Generate user stories', 'Generate problem statements'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Storyboard') {
      await addEntry({
        role: 'assistant',
        heading: '🎬 Storyboard',
        content: `A storyboard visualises the sequence of steps a user goes through to accomplish a goal — like a comic strip for your product experience.\n\n**Why it works**\nIt makes abstract scenarios tangible. Teams can spot friction, missing steps, and emotional shifts that are invisible in text.\n\n**How to create one**\n1. Pick a specific user scenario (e.g. "user discovers the app for the first time")\n2. Define 6–8 frames covering the key steps\n3. For each frame: sketch the scene (stick figures work fine), write what the user is doing and feeling\n4. Highlight the moments of friction — these are your design opportunities\n\n**When to use it**\nEarly in the Define phase to align the team on the user journey before going into UI design.`,
        learnMoreActions: ['Persona', 'User Story', 'Job-to-be-done', 'Customer Journey Map'],
        deeperActions: ['Create User Journey template'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Customer Journey Map') {
      await addEntry({
        role: 'assistant',
        heading: '🧭 Customer Journey Map',
        content: `A Customer Journey Map visualises the end-to-end experience of a user — from first awareness of your product to long-term use — including their actions, thoughts, emotions, and pain points at each stage.\n\n**Key sections**\n• **Stages:** Awareness → Discovery → Onboarding → Regular Use → Loyalty\n• **Touchpoints:** Where does the user encounter your product or brand?\n• **Emotions:** What are they feeling at each stage?\n• **Pain points:** Where do they get stuck or frustrated?\n• **Opportunities:** What could be improved?\n\n**Tip**\nBase it on real research data — don't guess at emotions or pain points.`,
        learnMoreActions: ['Persona', 'Problem Statement', 'Storyboard', 'Empathy Map', 'Affinity Map'],
        deeperActions: ['Create Customer Journey Map template'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Empathy Map') {
      await addEntry({
        role: 'assistant',
        heading: '🤝 Empathy Map',
        content: `An Empathy Map captures what a user says, thinks, does, and feels — giving you a 360° view of their experience.\n\n**The four quadrants**\n• **Says:** Direct quotes from research\n• **Thinks:** What they're thinking but might not say out loud\n• **Does:** Observable actions and behaviours\n• **Feels:** Emotional state\n\n**Add at the bottom:**\n• **Pains:** Frustrations, obstacles, fears\n• **Gains:** Goals, wishes, measures of success\n\n**When to use it**\nAfter your initial research, to synthesise raw data and build empathy before jumping into ideation.`,
        learnMoreActions: ['Persona', 'Problem Statement', 'Customer Journey Map', 'Affinity Map'],
        deeperActions: ['Create persona template', 'Generate problem statements'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else if (action === 'Affinity Map') {
      await addEntry({
        role: 'assistant',
        heading: '🗂️ Affinity Map',
        content: `Affinity Mapping (or Affinity Diagramming) helps you organise a large volume of qualitative data — observations, quotes, insights — into thematic clusters.\n\n**How to run it**\n1. Write each observation or quote on a separate card\n2. Silently group related cards together — let patterns emerge\n3. Label each cluster with a short theme name\n4. Look for clusters that appear across multiple participants — these are your strongest insights\n\n**When to use it**\nAfter interviews, surveys, or research sessions when you have a lot of raw data and need to find patterns.\n\n**Output**\nA prioritised set of themes that directly inform your problem statements, personas, and design decisions.`,
        learnMoreActions: ['Persona', 'Problem Statement', 'Empathy Map', 'Customer Journey Map'],
        deeperActions: ['Generate problem statements'],
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Generate POV statements', 'Complete Define'],
      })

    } else {
      await askAI(action)
    }
  }

  const ThinkingDots = () => (
    <div className="flex items-center gap-2 mb-6">
      <div className="flex gap-1">
        {[0, 1, 2].map(i => (
          <span key={i} className="w-2 h-2 rounded-full" style={{ background: 'var(--color-accent)', opacity: 0.5, animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }} />
        ))}
      </div>
      <span className="text-xs" style={{ color: '#5a5f78' }}>UXORA is thinking…</span>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
        Loading…
      </div>
    )
  }

  return (
    <PhaseLayout
      phaseId="define"
      phaseLabel="Define"
      projectName={project?.name}
      onSend={(text, files) => handleAction(text, files)}
      inputDisabled={thinking}
    >
      {entries.map(entry => (
        <ChatMessage key={entry.id} entry={entry} onAction={handleAction} />
      ))}
      {thinking && <ThinkingDots />}
    </PhaseLayout>
  )
}
