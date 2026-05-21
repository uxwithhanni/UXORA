import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function ProjectPlanPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('project-plan')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Project Plan',
        confidence: 'medium',
        isSuggestion: true,
        isAdapted: true,
        content: `Based on your inputs, here is your personalised project plan:\n\n**Project Goals**\nDevelop a user-friendly product using a structured Design Thinking approach, validated through user research and iterative testing.\n\n**Duration**\nApprox. 6–10 weeks depending on scope and team size.\n\n**Recommended Methods**\n• Contextual interviews (Understand)\n• Empathy mapping and persona creation (Define)\n• Brainwriting and SCAMPER (Ideation)\n• Concept sheets and wireframes (Design)\n• Usability testing with think-aloud protocol (Testing)\n\n**Phase Overview**\n1. Understand — 1–2 weeks\n2. Define — 1 week\n3. Ideation — 1 week\n4. Design — 1–2 weeks\n5. Testing — 1–2 weeks\n\n**Hints**\n⚠ Make sure to involve real users early. Assumptions without validation are the leading cause of product failure.`,
        actions: ['Start Understand Phase', 'Plan Project Kick Off', 'Download Plan'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })
    if (action === 'Start Understand Phase') {
      await completePhase('understand')
    } else if (action === 'Plan Project Kick Off') {
      await completePhase('kick-off')
    } else if (action === 'Download Plan') {
      await addEntry({
        role: 'assistant',
        heading: 'Download Ready',
        confidence: 'high',
        content: `Your project plan is ready for download. In the full version, this would generate a formatted PDF. Use Ctrl/Cmd + P to print this page as a PDF for now.`,
        actions: ['Start Understand Phase', 'Plan Project Kick Off'],
      })
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to do next?`,
        actions: ['Start Understand Phase', 'Plan Project Kick Off', 'Download Plan'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="project-plan"
      phaseLabel="Project Plan"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
