import React, { useEffect, useMemo, useRef, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import PhaseContent from '../../components/PhaseContent'
import { usePhase } from '../../lib/usePhase'
import { stripMarkdown } from '../../lib/stripMarkdown'
import type { ChatEntry } from '../../types/project'
import { readApiError } from '../../lib/apiError'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'

export const CONTENT_VERSION_DATE = '2026-05-25T12:00:00.000Z'

type IdeationEntrySeed = Omit<ChatEntry, 'id' | 'createdAt'>

export const IDEATION_SUMMARY = {
  heading: '✅ Ideation complete',
  content: `Super! You have gathered enough ideas and carefully evaluated them all. Now you have decided on a solution and can move on to the next phase.

**Tip**
Upload results or documents here to be able to access insights at a later stage.

Are you ready for the next phase?`,
  primaryAction: 'Start Design phase',
  secondaryAction: 'Repeat',
} as const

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

export function getInitialIdeationEntry(): IdeationEntrySeed {
  return {
    role: 'assistant',
    heading: '💡 Ideation',
    isAdapted: true,
    content: `Let's go! 🏁

In the previous phase, you already have a good foundation for your product. In this phase, you will now develop concrete product ideas for your user's problems.

**Tip**
Inspiration requires good impulses and creative minds. It is best to schedule a workshop for this.
• ~ 2 weeks. Preparation, execution, and follow-up take time.
• Plan the workshop with enough lead time if you need specific participants.

How would you like to proceed?`,
    actions: ['Plan ideation workshop', 'Generate ideas', 'Complete Ideation'],
  }
}

const METHOD_DETAILS: Record<string, IdeationEntrySeed> = {
  'Braindump': {
    role: 'assistant',
    heading: '🧠 Braindump',
    content: 'Write down every idea that comes to mind without filtering or judging. Set a timer for 10 minutes and let thoughts flow freely onto paper. Quantity over quality.\n\n• Works best alone before group sessions\n• No criticism allowed during the dump\n• Review and group after the time is up',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  'Brainwriting': {
    role: 'assistant',
    heading: '✍️ Brainwriting',
    content: 'Each participant writes ideas silently on paper, then passes the sheet for others to build on.\n\n• Avoids "loudest voice" bias of spoken brainstorming\n• Typically 3 ideas per person per round, 3–5 rounds\n• Works well with 4–8 people',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  'How might we?': {
    role: 'assistant',
    heading: '🤔 How might we?',
    content: 'Reframe problem statements as open-ended opportunities: "How might we [solve X] for [user]?"\n\n• Each HMW question sparks a different angle\n• Avoid too-broad ("How might we make everything better?") or too-narrow questions\n• Generate 20+ HMW questions before selecting the best ones',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  '5-Whys': {
    role: 'assistant',
    heading: '❓ 5-Whys',
    content: 'Ask "Why?" five times to drill down to the root cause of a problem.\n\n• Start with a clear problem statement\n• Each answer becomes the next "why"\n• Reveals underlying causes instead of surface symptoms',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  'SCAMPER': {
    role: 'assistant',
    heading: '🔀 SCAMPER',
    content: 'A checklist of creative provocations to transform existing ideas:\n\n• **S**ubstitute — what can be replaced?\n• **C**ombine — what can be merged?\n• **A**dapt — what can be adjusted?\n• **M**odify / Magnify — what can be changed in scale?\n• **P**ut to other uses — new context?\n• **E**liminate — what can be removed?\n• **R**everse / Rearrange — what if flipped?',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  'Challenge assumptions': {
    role: 'assistant',
    heading: '🧩 Challenge assumptions',
    content: 'List every assumption behind your product or idea, then ask: what if the opposite were true?\n\n• Forces you to question givens\n• Often reveals hidden opportunities\n• Best done as a team to surface different mental models',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  '6 Thinking Hats': {
    role: 'assistant',
    heading: '🎩 6 Thinking Hats',
    content: `De Bono's method for parallel thinking — each "hat" represents a mode:\n\n• 🤍 White — facts and data\n• ❤️ Red — emotions and gut feeling\n• 🖤 Black — caution and risks\n• 💛 Yellow — optimism and benefits\n• 💚 Green — creativity and new ideas\n• 💙 Blue — process and facilitation\n\nRotate hats to explore all angles before deciding.`,
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  'Crazy8': {
    role: 'assistant',
    heading: '✏️ Crazy 8',
    content: 'Sketch 8 different solutions in 8 minutes — one per panel on a folded A4 sheet.\n\n• Forces rapid ideation beyond the obvious first idea\n• Quantity over quality — no perfectionism\n• Great for UI/UX flows and feature concepts\n• Debrief: each person presents their 8, then the group dot-votes',
    isOutcome: true,
    actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
  },
  'Card Sorting': {
    role: 'assistant',
    heading: '🃏 Card Sorting',
    content: 'Write one idea per card, then sort the cards into groups that make sense together.\n\n• Helps reveal natural categories and mental models\n• Use open sorting to discover themes and closed sorting to validate existing buckets\n• Useful before prioritising features or themes',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'Affinity Mapping': {
    role: 'assistant',
    heading: '🧲 Affinity Mapping',
    content: 'Place related ideas near each other until larger themes begin to emerge.\n\n• Excellent for large, messy sets of brainstormed notes\n• Focus on similarity first, naming later\n• Great for teams because patterns become visible together',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'Mind Mapping': {
    role: 'assistant',
    heading: '🌐 Mind Mapping',
    content: 'Start with a central problem or opportunity, then branch outward into related ideas, sub-ideas, and connections.\n\n• Shows how themes influence each other\n• Helps expand promising concepts before choosing one\n• Best when you want both structure and exploration',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'Themecluster': {
    role: 'assistant',
    heading: '🧩 Themecluster',
    content: 'Cluster ideas into broader topic areas and label each cluster with the core theme it represents.\n\n• Useful when many ideas overlap but use different wording\n• Makes strategic patterns easier to discuss\n• Helps teams move from raw ideas to clearer directions',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'Heatmap': {
    role: 'assistant',
    heading: '🔥 Heatmap',
    content: 'Mark ideas visually with votes, dots, or scores so you can immediately see where interest is highest.\n\n• Fast way to identify hotspots in a large idea set\n• Makes group energy visible at a glance\n• Works well after clustering, when you need to narrow options',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'Pairwise comparison': {
    role: 'assistant',
    heading: '⚖️ Pairwise comparison',
    content: 'Compare two ideas at a time and decide which one is stronger against the same criterion.\n\n• Reduces the overwhelm of ranking many ideas at once\n• Creates a clearer priority order through repeated choices\n• Helpful when several ideas seem equally promising',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'Risk/Reward chart': {
    role: 'assistant',
    heading: '⚖️ Risk/Reward chart',
    content: 'Plot ideas on a simple matrix: potential reward on one axis, implementation risk on the other.\n\n• Highlights quick wins versus high-risk bets\n• Supports more balanced decision-making\n• Helpful when feasibility matters as much as desirability',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
  'User Value Ranking': {
    role: 'assistant',
    heading: '🏆 User Value Ranking',
    content: 'Rank ideas by the value they would create for the user, not by internal preference or excitement.\n\n• Keeps decisions aligned with real user benefit\n• Useful for breaking ties between equally feasible options\n• Works best when tied back to research insights and pain points',
    isOutcome: true,
    actions: ['Complete Ideation'],
  },
}

export function getIdeationMethodDetails(action: string): IdeationEntrySeed | undefined {
  return METHOD_DETAILS[action]
}

export function getIdeationResponse(action: string): IdeationEntrySeed | undefined {
  if (action === 'Plan ideation workshop') {
    return {
      role: 'assistant',
      heading: '🗓️ Plan ideation workshop',
      content: `Let's go! 🏁

A workshop is a good idea. It brings creative minds together and provides a good place to develop an idea intensively.

**Participants**
Who should be part of the idea generation? Plan a mixed group with different perspectives to develop as many different ideas as possible.

**Content**
• Generating ideas and brainstorming
• Selecting ideas
• Elaborating features and flows
• Scribbling and designing
• Building a prototype

**Duration**
Depending on the results you want to achieve in the workshop, plan several hours to days.
• Brainstorming: 1/2 - 1 day
• Develop idea: + 1-2 days, depending on the degree of elaboration
• Build prototype: + 1-2 days, depending on the testing scope and the extent of the product`,
      actions: ['Generate ideas', 'Cluster and evaluate ideas', 'Complete Ideation'],
    }
  }

  if (action === 'Generate ideas') {
    return {
      role: 'assistant',
      heading: '💡 Generate ideas',
      content: `Let's go! 🏁

Let your creativity run free! Grab a pen and a sheet of paper and collect as many ideas as possible.
It's not about finding the best solution right away, but about getting inspired. So what are you waiting for?
Choose the idea that best solves your problem. Not what you or others like best.

**Recommended methods**
• Braindump
• Brainwriting
• How might we?
• 5-Whys
• SCAMPER
• Challenge assumptions
• 6 Thinking Hats
• Crazy8

Do you want me to go into specific methods? No problem! I am happy to help you use methods purposefully and implement them.`,
      learnMoreActions: ['Braindump', 'Brainwriting', 'How might we?', '5-Whys', 'SCAMPER', 'Challenge assumptions', '6 Thinking Hats', 'Crazy8'],
      actions: ['Cluster and evaluate ideas', 'Complete Ideation'],
    }
  }

  if (action === 'Cluster and evaluate ideas') {
    return {
      role: 'assistant',
      heading: '🗂️ Cluster and evaluate ideas',
      content: `You have collected enough ideas? Time to cluster and evaluate them!

**Recommended methods**
• Card sorting
• Affinity Mapping
• Mind mapping
• Themecluster
• Heatmap
• Pairwise comparison
• Risk/Reward chart
• User Value Ranking

Do you want me to go into specific methods? No problem! I am happy to help you use methods purposefully and implement them.`,
      learnMoreActions: ['Card Sorting', 'Affinity Mapping', 'Mind Mapping', 'Themecluster', 'Heatmap', 'Pairwise comparison', 'Risk/Reward chart', 'User Value Ranking'],
      actions: ['Complete Ideation'],
    }
  }

  return getIdeationMethodDetails(action)
}

function getGenericResponse(files: File[]): IdeationEntrySeed {
  const uploaded = files.length > 0 ? `\n\nI can see your uploaded files: ${files.map(file => file.name).join(', ')}.` : ''
  return {
    role: 'assistant',
    heading: '💬 Continue ideation',
    content: `I can help you plan an ideation workshop, generate ideas, or cluster and evaluate them.${uploaded}\n\nChoose one of the suggested actions to continue.`,
    actions: ['Plan ideation workshop', 'Generate ideas', 'Cluster and evaluate ideas', 'Complete Ideation'],
  }
}

export default function IdeationPage() {
  const { project, entries, loading, addEntry, replaceEntries, completePhase, projectId } = usePhase('ideation')
  const initialized = useRef(false)
  const [view, setView] = useState<'chat' | 'summary'>('chat')
  const [thinking, setThinking] = useState(false)

  useEffect(() => {
    if (loading || !projectId) return

    const phase = project?.phases.find(p => p.id === 'ideation')
    if (phase?.status === 'done') {
      setView('summary')
      return
    }

    if (initialized.current) return
    initialized.current = true

    const isStale = entries.length > 0 && entries.every(entry => entry.createdAt < CONTENT_VERSION_DATE)
    const needsInit = isStale || entries.length === 0
    if (!needsInit) return

    replaceEntries([getInitialIdeationEntry()]).catch(console.error)
  }, [entries, loading, project, projectId, replaceEntries])

  const summaryArtifacts = useMemo(() => {
    const artifacts: Array<{ label: string; filename: string; onDownload: () => void }> = []

    entries.forEach(entry => {
      if (entry.researchContent && entry.researchLabel) {
        const label = entry.researchLabel
        artifacts.push({
          label: entry.heading ?? label,
          filename: label.toLowerCase().endsWith('.pdf') ? label : `${label}.pdf`,
          onDownload: () => iframePrint(entry.researchContent!),
        })
      }
    })

    return artifacts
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

  const projectContext = useMemo(() => [
    project?.name ? `Project: ${project.name}` : '',
    project?.researchResults?.research ? `Research findings: ${String(project.researchResults.research).slice(0, 400)}` : '',
    project?.researchResults?.competitors ? `Competitor analysis: ${String(project.researchResults.competitors).slice(0, 400)}` : '',
    ...entries.slice(-8).map(e => `${e.role === 'user' ? 'User' : 'Assistant'}: ${e.heading ? `${e.heading}\n` : ''}${e.content}`),
  ].filter(Boolean).join('\n\n'), [entries, project])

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

  const DEFAULT_IDEATION_ACTIONS = ['Plan ideation workshop', 'Generate ideas', 'Cluster and evaluate ideas', 'Complete Ideation']

  async function askAI(userText: string) {
    setThinking(true)
    try {
      const history: APIChatMessage[] = entries.slice(-12).map(e => ({
        role: e.role as 'user' | 'assistant',
        content: e.heading ? `${e.heading}\n${e.content}` : e.content,
      }))
      history.push({ role: 'user', content: userText })
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, phase: 'ideation', phaseLabel: 'Ideation', projectContext }),
      })
      if (!res.ok) {
        const msg = await readApiError(res)
        await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: DEFAULT_IDEATION_ACTIONS })
        return
      }
      const data: ChatResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        actions: data.actions?.length ? data.actions : DEFAULT_IDEATION_ACTIONS,
        isOutcome: true,
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the AI service.\n\nTechnical detail: ${msg}`, actions: DEFAULT_IDEATION_ACTIONS })
    } finally {
      setThinking(false)
    }
  }

  async function handleAction(action: string, files: File[] = []) {
    if (action === '__repeat__' || action === 'Repeat') {
      setView('chat')
      return
    }

    if (action === 'Start Design phase') {
      await completePhase('design')
      return
    }

    if (action === 'Complete Ideation') {
      setView('summary')
      completePhase().catch(console.error)
      return
    }

    const content = files.length > 0
      ? `${action}${action ? '\n' : ''}Uploaded: ${files.map(file => file.name).join(', ')}`
      : action

    await addEntry({ role: 'user', content })

    const response = getIdeationResponse(action)
    if (response) {
      setThinking(true)
      try {
        await addEntry(response)
      } finally {
        setThinking(false)
      }
    } else {
      await askAI(content)
    }
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
      Loading…
    </div>
  )

  if (view === 'summary') {
    return (
      <PhaseLayout
        phaseId="ideation"
        phaseLabel="Ideation"
        projectName={project?.name}
        onSend={(text, files) => handleAction(text, files)}
        inputDisabled={thinking}
        scrollToTop
      >
        <div
          className="rounded-2xl p-7 mb-8"
          style={{ background: 'var(--color-surface)', border: '1.5px solid rgba(52,211,153,0.35)' }}
        >
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5" style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}>
            ✅
          </div>
          <h2 className="text-xl font-bold mb-4" style={{ color: '#e8eaf0' }}>
            {IDEATION_SUMMARY.heading}
          </h2>
          <div className="mb-6">
            <PhaseContent content={IDEATION_SUMMARY.content} />
          </div>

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
                {summaryArtifacts.map(artifact => (
                  <button
                    key={artifact.filename}
                    onClick={artifact.onDownload}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors w-full"
                    style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                  >
                    <span className="text-xl">📄</span>
                    <div className="text-left flex-1">
                      <p className="font-medium" style={{ color: '#e8eaf0' }}>{artifact.filename}</p>
                      <p className="text-xs" style={{ color: '#8b91a8' }}>{artifact.label}</p>
                    </div>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleAction(IDEATION_SUMMARY.primaryAction)}
              className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-accent)', color: '#fff' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
            >
              {IDEATION_SUMMARY.primaryAction} →
            </button>
            <button
              onClick={() => handleAction(IDEATION_SUMMARY.secondaryAction)}
              className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              {IDEATION_SUMMARY.secondaryAction}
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
      phaseId="ideation"
      phaseLabel="Ideation"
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
