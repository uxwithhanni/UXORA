import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function IdeationPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('ideation')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Ideation',
        confidence: 'medium',
        isAdapted: true,
        content: `Welcome to Ideation! 💡\n\nThis is where creativity takes over. The goal is to generate as many ideas as possible — quantity over quality at this stage. You'll cluster and evaluate them afterwards.\n\nTip: Upload any sketches, sticky notes, or workshop outputs you already have to feed them into the process.\n\nHow would you like to start?`,
        actions: ['Plan Workshop', 'Generate Ideas', 'Cluster & Evaluate Ideas', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Plan Workshop') {
      await addEntry({
        role: 'assistant',
        heading: 'Plan Ideation Workshop',
        confidence: 'medium',
        isAdapted: true,
        content: `**Workshop Planning Guide**\n\n**Participants:** 4–8 people (mix of roles: designers, developers, stakeholders, potential users)\n\n**Duration:** 2–3 hours\n\n**Suggested Agenda:**\n1. Warm-up exercise (15 min)\n2. Problem statement recap (10 min)\n3. Individual idea generation — Brainwriting (20 min)\n4. Share & explain ideas (15 min)\n5. Clustering ideas by theme (20 min)\n6. Dot voting to prioritise (15 min)\n7. Top ideas discussion (25 min)\n\n**Materials:** Sticky notes, markers, whiteboard or Miro board`,
        actions: ['Generate Ideas', 'Cluster & Evaluate Ideas', 'Complete Phase'],
      })
    } else if (action === 'Generate Ideas') {
      await addEntry({
        role: 'assistant',
        heading: 'Generate Ideas',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended ideation methods for your project:**\n\n• **Brainwriting** — Each person writes ideas silently, then passes the sheet for others to build on\n• **SCAMPER** — Substitute, Combine, Adapt, Modify, Put to other uses, Eliminate, Reverse\n• **How Might We** — Reframe problems as opportunities using "How might we…" questions\n• **Crazy 8s** — Sketch 8 ideas in 8 minutes to push beyond the obvious\n\nWould you like me to explain any of these methods in detail?`,
        actions: ['Explain Brainwriting', 'Explain SCAMPER', 'Cluster & Evaluate Ideas', 'Plan Workshop', 'Complete Phase'],
      })
    } else if (action === 'Cluster & Evaluate Ideas') {
      await addEntry({
        role: 'assistant',
        heading: 'Cluster & Evaluate Ideas',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended clustering & evaluation methods:**\n\n• **Affinity Mapping** — Group ideas by theme to see patterns emerge\n• **Dot Voting** — Team members place dots on their favourite ideas to prioritise\n• **Impact / Effort Matrix** — Plot ideas on a 2x2 grid to identify quick wins vs. big bets\n• **COCD Box** — Sort ideas into "Now", "Wow", and "How" categories\n\nTip: Share your idea list or photos from your workshop and UXORA will help you cluster them.`,
        actions: ['Complete Phase', 'Generate Ideas', 'Plan Workshop'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Ideation Phase Complete ✓',
        confidence: 'high',
        content: `The Ideation phase is done. Before you move on, would you like to share any documents or notes for the Design phase? This helps UXORA tailor the next steps to your specific ideas.\n\nYou can drag & drop files into the input field below.`,
        actions: ['Start Design Phase', 'Skip'],
      })
    } else if (action === 'Start Design Phase' || action === 'Skip') {
      await completePhase('design')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Got it. What would you like to do next?`,
        actions: ['Plan Workshop', 'Generate Ideas', 'Cluster & Evaluate Ideas', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="ideation" phaseLabel="Ideation" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
