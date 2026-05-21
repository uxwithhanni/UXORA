import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function KickOffPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('kick-off')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Project Kick Off',
        confidence: 'low',
        content: `Welcome to the Project Kick Off phase!\n\nThis phase helps you and your team align on project goals, target group, and framework conditions before diving into the Design Thinking process.\n\nHow would you like to proceed?`,
        actions: ['Create Checklist', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Create Checklist') {
      await addEntry({
        role: 'assistant',
        heading: 'Kick Off Checklist',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here is your Kick Off checklist:\n\n**Project Goals**\n☐ Define the main goal of the project\n☐ Identify measurable success criteria\n☐ Agree on project scope (in-scope / out-of-scope)\n\n**Target Group**\n☐ Who are the primary users?\n☐ What are their key characteristics?\n☐ What problems are we solving for them?\n\n**Product Description**\n☐ What is the product or service?\n☐ What makes it different from existing solutions?\n\n**Framework Conditions**\n☐ What is the timeline and key milestones?\n☐ Who is in the team and what are their roles?\n☐ What is the budget?\n\n**Procedure & Organisation**\n☐ Which methods and tools will be used?\n☐ How will decisions be made?\n☐ How will progress be tracked?`,
        actions: ['Download as PDF', 'Customise Checklist', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await completePhase('project-start')
    } else if (action === 'Download as PDF') {
      await addEntry({
        role: 'assistant',
        heading: 'Download Ready',
        confidence: 'high',
        content: `Your checklist is ready. In the full version, this would generate a downloadable PDF. For now, you can use your browser's print function (Ctrl/Cmd + P) to save this page as a PDF.`,
        actions: ['Customise Checklist', 'Complete Phase'],
      })
    } else if (action === 'Customise Checklist') {
      await addEntry({
        role: 'assistant',
        heading: 'Customise Your Checklist',
        confidence: 'medium',
        content: `Tell me what you'd like to change or add to the checklist. You can type your requirements below and I'll update the checklist for you.`,
        actions: ['Complete Phase'],
      })
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you for the input. What would you like to do next?`,
        actions: ['Create Checklist', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="kick-off"
      phaseLabel="Project Kick Off"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
