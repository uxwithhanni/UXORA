import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function DesignPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('design')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Design',
        confidence: 'medium',
        isAdapted: true,
        content: `In the Design phase, you'll turn your best ideas into concrete concepts and visual proposals.\n\nYou'll create a concept sheet, define features, and generate or get design proposals — all tailored to your product idea.\n\nWhat would you like to start with?`,
        actions: ['Describe Product Idea', 'Define Features', 'Generate Designs', 'Get Design Proposals', 'Create Inspiration List', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Describe Product Idea') {
      await addEntry({
        role: 'assistant',
        heading: 'Concept Sheet',
        confidence: 'medium',
        isSuggestion: true,
        content: `Let me ask you a few questions to create your concept sheet. Answer as many as you can:\n\n1. What is the core value proposition of your product in one sentence?\n2. Who is the primary user?\n3. What is the main task the product must support?\n4. What differentiates it from existing solutions?\n5. What is the expected main interaction (web app, mobile, voice, etc.)?\n\nType your answers below and I'll generate your concept sheet.`,
        actions: ['Skip to Define Features'],
      })
    } else if (action === 'Get Design Proposals') {
      await addEntry({
        role: 'assistant',
        heading: 'Design Proposals',
        confidence: 'medium',
        isSuggestion: true,
        content: `⚠️ These are general design ideas — not final designs. Use them as inspiration only.\n\n**Proposal 1: Dashboard-first layout**\nCentral dashboard showing all project phases with progress indicators. Clean, data-forward design.\n\n**Proposal 2: Chat-first interface**\nConversational interface where the AI guides the user step by step. Minimal chrome, focus on content.\n\n**Proposal 3: Wizard flow**\nStep-by-step wizard that walks users through each phase with no navigation required.\n\nWhich direction resonates most with your vision?`,
        actions: ['Generate Designs', 'Create Inspiration List', 'Complete Phase'],
      })
    } else if (action === 'Create Inspiration List') {
      await addEntry({
        role: 'assistant',
        heading: 'Inspiration Sources',
        confidence: 'medium',
        isAdapted: true,
        content: `Here are curated inspiration sources for your product:\n\n**Design Systems & Patterns**\n• material.io — Google Material Design\n• atlassian.design — Atlassian Design System\n• carbondesignsystem.com — IBM Carbon\n\n**UI Inspiration**\n• dribbble.com — Search "AI dashboard" or "onboarding flow"\n• mobbin.com — Real app screenshots\n• land-book.com — Landing pages\n\n**Competitors & Adjacent Products**\n• miro.com — Collaboration and workshops\n• notion.so — Structured documentation\n• nngroup.com — UX research best practices`,
        actions: ['Generate Designs', 'Get Design Proposals', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Design Phase Complete ✓',
        confidence: 'high',
        content: `The Design phase is complete. Share any concept documents or wireframes you've created — they'll help UXORA tailor the Testing phase for your specific design.\n\nNext up: Testing — where you'll validate your designs with real users.`,
        actions: ['Start Testing Phase', 'Skip'],
      })
    } else if (action === 'Start Testing Phase' || action === 'Skip') {
      await completePhase('testing')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to do next in the Design phase?`,
        actions: ['Describe Product Idea', 'Define Features', 'Generate Designs', 'Get Design Proposals', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="design" phaseLabel="Design" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
