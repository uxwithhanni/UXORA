import React, { useEffect, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

type Step = 'welcome' | 'collect-info' | 'generic-plan' | 'done'

export default function ProjectStartPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('project-start')
  const [step, setStep] = useState<Step>('welcome')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Project Start',
        confidence: 'low',
        content: `Welcome! This is where we lay the foundation for your project.\n\nYou have two options to get started:\n\n• **Collect Information** — Answer a series of questions so UXORA can create a personalised project plan tailored to your specific context.\n\n• **Create Generic Project Plan** — Skip the questionnaire and get the classic 5-stage Design Thinking process immediately.`,
        actions: ['Collect Information', 'Create Generic Project Plan'],
      })
      setStep('welcome')
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Collect Information') {
      setStep('collect-info')
      await addEntry({
        role: 'assistant',
        heading: 'Collect Information',
        confidence: 'low',
        content: `Great choice! Answering a few questions will help UXORA build a project plan that truly fits your needs.\n\nBefore we start: what is the name of your project?`,
        actions: [],
      })
    } else if (action === 'Create Generic Project Plan') {
      setStep('generic-plan')
      await addEntry({
        role: 'assistant',
        heading: 'Generic Project Plan',
        confidence: 'high',
        isSuggestion: true,
        content: `Here is your generic Design Thinking project plan:\n\n1. **Understand** — Research your users and usage context\n2. **Define** — Create personas, user journeys, and problem statements\n3. **Ideation** — Generate and cluster ideas\n4. **Design** — Create concepts and design proposals\n5. **Testing** — Build prototypes and run usability tests\n\nEach phase builds on the previous one. You can skip phases or revisit them at any time.`,
        actions: ['Start Project Plan', 'Go to Project Kick Off'],
      })
    } else if (action === 'Start Project Plan') {
      await completePhase('project-plan')
    } else if (action === 'Go to Project Kick Off') {
      await completePhase('kick-off')
    } else if (action === 'Complete Phase') {
      await completePhase('project-plan')
    } else if (action === 'Save & Go to Kick Off') {
      await completePhase('kick-off')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you for sharing that. To move forward, would you like to continue with the questionnaire or jump to a different step?`,
        actions: ['Continue Questionnaire', 'Complete Phase', 'Save & Go to Kick Off'],
      })
    }
  }

  async function handleSend(text: string) {
    if (!text) return
    await handleAction(text)
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="project-start"
      phaseLabel="Project Start"
      projectName={project?.name}
      onSend={(text) => handleSend(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
