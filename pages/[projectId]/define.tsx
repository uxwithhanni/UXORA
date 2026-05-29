import React, { useEffect, useMemo, useRef, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'
import { readApiError } from '../../lib/apiError'
import { stripMarkdown } from '../../lib/stripMarkdown'
import type { CheckboxItem } from '../../types/project'
import type { DefineRequestType, DefineResponse } from '../api/define'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'

const CONTENT_VERSION_DATE = '2026-05-25T12:00:00.000Z'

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

function iframePrint(html: string) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:800px;height:1px;border:none;'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument ?? iframe.contentWindow?.document
  if (!doc) {
    document.body.removeChild(iframe)
    return
  }
  doc.open()
  doc.write(html)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow?.print()
    setTimeout(() => { try { document.body.removeChild(iframe) } catch {} }, 2000)
  }, 400)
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
  const [view, setView] = useState<'chat' | 'summary'>('chat')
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

  async function callDefineAPI(type: DefineRequestType, userInput: string, files: File[] = [], fields: string[] = selectedFields) {
    setThinking(true)
    try {
      const res = await fetch('/api/define', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          userInput,
          selectedFields: fields,
          uploadedFiles: files.map(f => f.name),
          projectContext,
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
        await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Complete Define'] })
        return
      }
      const data: ChatResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        actions: data.actions?.length ? data.actions : ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Complete Define'],
        isOutcome: true,
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the AI service.\n\nTechnical detail: ${msg}\n\nCheck your API key in \`.env.local\`.`, actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Complete Define'] })
    } finally {
      setThinking(false)
    }
  }

  useEffect(() => {
    if (loading || !projectId) return

    const phase = project?.phases.find(p => p.id === 'define')
    if (phase?.status === 'done') {
      setView('summary')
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
        isAdapted: true,
        content: `Once you've gathered all the relevant information, your goals should be clearly defined. This will help you later to place features more effectively within the product. It ensures that your product... Furthermore, you'll be able to prioritize your features more easily and set up red routes more efficiently.

**🎯 Outcomes**
• User stories maintain user context
• Identify problems
• Understand cost and risk factors
• Identify opportunities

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
        actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Complete Define'],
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
      await callDefineAPI('personas', 'Generate blank persona template', [], fields)
    } else if (templateType === 'user-journeys') {
      await callDefineAPI('user-journeys', 'Generate blank user journey template', [], fields)
    } else if (templateType === 'customer-journey-maps') {
      await callDefineAPI('customer-journey-maps', 'Generate blank customer journey map template', [], fields)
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

    if (pendingAction) {
      const currentPending = pendingAction
      setPendingAction(null)
      const content = files.length > 0 ? `${action}${action ? '\n' : ''}Uploaded: ${files.map(file => file.name).join(', ')}` : action
      await addEntry({ role: 'user', content })
      await callDefineAPI(currentPending, action, files)
      return
    }

    if (action === '__repeat__' || action === 'Repeat') {
      setView('chat')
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
        content: `Do you need help creating a persona? No problem, I am happy to help you set up a template that fits your goals.

Here are some building blocks that you can add to your template:

💡 **Tip: Name**
Think of an important name that stays in your memory and reflects the activity of the topic, e.g. Emily Strawberry.

**Fictional user**
A persona is intended to fictitiously represent a user group. Make sure that the fictional character does not resemble a specific user too closely.

Your template will include: **Image**, **Basic data**, **Demographic data**, **Goals and Needs**, **Pain Points & Challenges**, and optionally **User context**, **Motivation & point of view**, **Behavior & Usage Patterns**, and **Quote or Motto**.

If you want, I can create pre-filled personas for you based on your research and interviews.

How would you like to proceed?`,
        actions: ['Fill template with your information', 'Generate template'],
      })
    } else if (action === 'Create User Journey template') {
      setTemplateType('user-journeys')
      setSelectedFields(getDefaultSelectedFields(USER_JOURNEY_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '🗺️ Create User Journey Template',
        content: `Do you need help creating your user journeys? No problem! I am happy to help you develop at least some starting points.

Your template will include: **Phases**, **Touchpoints**, **Channels and platforms**, **Emotions & Thoughts**, and optionally **Duration**.

If you want, I can create pre-filled user journeys for you, based on your research and interviews.

How would you like to proceed?`,
        actions: ['Fill template with your information', 'Generate template'],
      })
    } else if (action === 'Create Customer Journey Map template') {
      setTemplateType('customer-journey-maps')
      setSelectedFields(getDefaultSelectedFields(CUSTOMER_JOURNEY_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '🗺️ Create Customer Journey Map Template',
        content: `Do you need help creating your Customer Journey Map? No problem! I am happy to help you develop at least some starting points.

Your template will include: **Phases**, **Touchpoints**, **Channels and platforms**, **Emotions & Thoughts**, **Pain points**, and optionally **Duration** and **Stakeholder & responsible persona**.

If you want, I can create pre-filled customer journey maps for you, based on your research and interviews.

How would you like to proceed?`,
        actions: ['Fill template with your information', 'Generate template'],
      })
    } else if (action === 'Generate user stories') {
      setPendingAction('user-stories')
      await addEntry({
        role: 'assistant',
        heading: '📖 Generate User Stories',
        content: `Let's start! 🏁

User stories are a precise description of a feature from a user's perspective. They help you highlight the added value of features, ensuring your product provides real benefits for your users.

**Bring your product to the next level**
1. Upload results from your surveys and interviews here, or describe processes in bullet points.
   Use graphic representations like user journeys or Customer Journey Maps for the best results.
2. Add user groups to your information to get tailored user stories.`,
        actions: [],
      })
    } else if (action === 'Generate problem statements') {
      setPendingAction('problem-statements')
      await addEntry({
        role: 'assistant',
        heading: '❗ Generate Problem Statements',
        content: `Let's go! 🏁

Problem statements help you to design your product more purposefully and design it more smartly. To do this for your product, I need more information from your research and interviews.

2. Take your problem statement to the next level: add the biggest pain points or user groups.
3. Add formatted user stories to get the best result.
4. Better: Use problem statements or personas as a base for your user stories or tickets.`,
        actions: [],
      })
    } else if (action === 'Complete Define') {
      setView('summary')
      completePhase().catch(console.error)
    } else if (action === 'Start Ideation Phase') {
      await completePhase('ideation')
    } else {
      await askAI(action)
    }
  }

  const summaryArtifacts = useMemo(() => {
    const arts: Array<{ label: string; filename: string; onDownload: () => void }> = []
    entries.forEach(entry => {
      if (entry.researchContent && entry.researchLabel) {
        const label = entry.researchLabel
        arts.push({
          label: entry.heading || label,
          filename: label.toLowerCase().endsWith('.pdf') ? label : `${label}.pdf`,
          onDownload: () => iframePrint(entry.researchContent!),
        })
      }
    })
    return arts
  }, [entries])

  const summaryInsights = useMemo(() =>
    entries
      .filter(e => e.isOutcome && !e.researchContent)
      .map(e => ({
        heading: e.heading ?? 'Finding',
        excerpt: (() => {
          const plain = stripMarkdown(e.content)
          return plain.length > 120 ? plain.slice(0, 120).trimEnd() + '…' : plain
        })(),
      }))
  , [entries])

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

  if (view === 'summary') {
    return (
      <PhaseLayout
        phaseId="define"
        phaseLabel="Define"
        projectName={project?.name}
        onSend={(text, files) => handleAction(text, files)}
        inputDisabled={thinking}
        scrollToTop
      >
        <div className="rounded-2xl p-7 mb-8" style={{ background: 'var(--color-surface)', border: '1.5px solid rgba(52,211,153,0.35)' }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5" style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}>
            ✅
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
            🎯 Define — complete
          </h2>
          <p className="text-sm leading-relaxed mb-3" style={{ color: '#a0a6bc' }}>
            You have now not only gathered information, but also understood it. You can see where challenges and problems exist and why. Once you have meaningfully processed all the results and have them readily available, you can start the next phase.
          </p>
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#a0a6bc' }}>
            Are you ready for the next phase?
          </p>

          {summaryInsights.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-3" style={{ color: '#e8eaf0' }}>💡 Key findings from this phase</h3>
              <div className="flex flex-col gap-2">
                {summaryInsights.map((insight, i) => (
                  <div key={i} className="rounded-xl px-4 py-3" style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)' }}>
                    <p className="text-sm font-semibold mb-1" style={{ color: '#e8eaf0' }}>{insight.heading}</p>
                    <p className="text-xs leading-relaxed" style={{ color: '#8b91a8' }}>{insight.excerpt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summaryArtifacts.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-3" style={{ color: '#e8eaf0' }}>📎 Created in this phase</h3>
              <div className="flex flex-col gap-2">
                {summaryArtifacts.map(art => (
                  <button
                    key={art.filename}
                    onClick={art.onDownload}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors w-full"
                    style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                  >
                    <span className="text-xl">📄</span>
                    <div className="text-left flex-1">
                      <p className="font-medium" style={{ color: '#e8eaf0' }}>{art.filename}</p>
                      <p className="text-xs" style={{ color: '#8b91a8' }}>{art.label}</p>
                    </div>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => completePhase('ideation')}
              className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-accent)', color: '#fff' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
            >
              Start Ideation Phase
            </button>
            <button
              onClick={() => setView('chat')}
              className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-surface-2)', color: '#e8eaf0', border: '1.5px solid var(--color-border)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              Repeat
            </button>
          </div>
        </div>

        <p className="text-xs font-medium mb-6" style={{ color: '#5a5f78' }}>↓ Conversation history</p>
        {entries.map(entry => (
          <ChatMessage key={entry.id} entry={entry} onAction={handleAction} />
        ))}
        {thinking && <ThinkingDots />}
      </PhaseLayout>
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
