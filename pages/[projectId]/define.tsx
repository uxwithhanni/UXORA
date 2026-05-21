import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function DefinePage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('define')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Define',
        confidence: 'medium',
        isAdapted: true,
        content: `In the Define phase, you synthesise your research into clear, actionable insights.\n\nYou will create tools like personas and user journeys to represent your users, and formulate a precise problem statement that will guide your ideation.\n\nWhat would you like to work on?`,
        actions: ['Create Persona Template', 'Create User Journey Template', 'Create Customer Journey Map', 'Generate User Stories', 'Generate Problem Statement', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Create Persona Template') {
      await addEntry({
        role: 'assistant',
        heading: 'Persona Template',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here is your persona template:\n\n**Name & Photo**\n[Name] — [Role / Archetype]\n\n**Demographics**\n• Age: \n• Occupation: \n• Location: \n• Tech savviness: ☐ Low ☐ Medium ☐ High\n\n**Goals**\n• Primary goal: \n• Secondary goal: \n\n**Pain Points**\n• \n• \n\n**Motivations**\n• \n\n**Quote**\n"[A representative quote from your research]"\n\nTip: Upload interview notes and UXORA will fill in this template based on your research.`,
        actions: ['Fill Based on Research', 'Download Template as PDF', 'Create User Journey Template', 'Generate Problem Statement', 'Complete Phase'],
      })
    } else if (action === 'Generate Problem Statement') {
      await addEntry({
        role: 'assistant',
        heading: 'Problem Statement',
        confidence: 'medium',
        isSuggestion: true,
        content: `Based on your research, here is a generated problem statement:\n\n**How Might We…**\n"How might we help non-technical professionals navigate the design process systematically so that they can develop user-centred products without needing prior UX expertise?"\n\nThis is a suggestion — feel free to refine it by typing your own version below, or provide more context and I'll regenerate.`,
        actions: ['Regenerate Problem Statement', 'Download as PDF', 'Generate User Stories', 'Complete Phase'],
      })
    } else if (action === 'Generate User Stories') {
      await addEntry({
        role: 'assistant',
        heading: 'User Stories',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here are generated user stories for your project:\n\n• As a **product manager**, I want to follow a structured design process so that I can be confident the final product meets user needs.\n• As a **startup founder**, I want AI guidance at each step so that I don't need to hire a UX consultant.\n• As a **design student**, I want downloadable templates so that I can use them in my coursework.\n• As a **team lead**, I want to track which phases are complete so that I can report progress to stakeholders.`,
        actions: ['Regenerate User Stories', 'Download as PDF', 'Generate Problem Statement', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Define Phase Complete ✓',
        confidence: 'high',
        content: `Great work! The Define phase is complete. Here's a summary:\n\n• Persona template created\n• User journey documented\n• Problem statement formulated\n• User stories generated\n\nNext up: Ideation — where you'll generate creative solutions to the problem you've defined.`,
        actions: ['Start Ideation Phase'],
      })
    } else if (action === 'Start Ideation Phase') {
      await completePhase('ideation')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to work on next?`,
        actions: ['Create Persona Template', 'Create User Journey Template', 'Generate User Stories', 'Generate Problem Statement', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="define" phaseLabel="Define" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
