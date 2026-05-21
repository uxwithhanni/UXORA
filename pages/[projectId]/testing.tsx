import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function TestingPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('testing')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Testing',
        confidence: 'medium',
        isAdapted: true,
        content: `Welcome to the Testing phase! 🧪\n\nHere you will validate your design with real users through usability testing. The goal is to find problems early — before expensive development — and gather evidence that your design actually works.\n\nHow would you like to begin?`,
        actions: ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Create Prototype') {
      await addEntry({
        role: 'assistant',
        heading: 'Create Prototype',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended prototyping tools for your project:**\n\n• **Figma** (figma.com) — Industry standard for interactive UI prototypes\n• **Marvel** (marvelapp.com) — Quick prototypes from static images\n• **InVision** (invisionapp.com) — Linking screens into clickable flows\n• **Paper prototyping** — Fastest way to test concepts before going digital\n\nStart with the fidelity that matches your current stage: paper sketches → wireframes → interactive mockup.`,
        actions: ['Prepare Usability Testing', 'Moderate Usability Testing', 'Evaluate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Prepare Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: 'Prepare Usability Testing',
        confidence: 'medium',
        isAdapted: true,
        content: `**Preparation steps:**\n\n1. Define your test goals — what specific questions do you want answered?\n2. Recruit 5–8 participants matching your target group\n3. Prepare a test script with tasks for participants to complete\n4. Choose your method: moderated vs. unmoderated, in-person vs. remote\n5. Pilot test with one person before the main sessions\n\nWhat would you like to do next?`,
        actions: ['Select Standardised Questionnaire', 'Generate Questionnaire', 'Moderate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Generate Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: 'Generated Usability Test Questionnaire',
        confidence: 'medium',
        isSuggestion: true,
        content: `**Pre-test questions:**\n1. How often do you use [product type]?\n2. What tools do you currently use for [task]?\n\n**Task 1:** Please [complete core task]. Think aloud as you do this.\n**Task 2:** Please [find specific feature]. Tell us what you expect to happen.\n**Task 3:** Please [complete secondary task].\n\n**Post-test questions (SUS scale):**\nRate 1–5 (Strongly Disagree → Strongly Agree):\n1. I think I would like to use this system frequently.\n2. I found the system unnecessarily complex.\n3. I thought the system was easy to use.\n4. I think I would need support to use this system.\n5. I found the various functions in this system well integrated.\n\n**Open questions:**\n• What did you like most?\n• What was most confusing?\n• What would you change?`,
        actions: ['Download as PDF', 'Moderate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Moderate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: 'Moderate Usability Testing',
        confidence: 'high',
        content: `**Tips for moderation:**\n\n• Remind participants: "We are testing the product, not you — there are no wrong answers"\n• Ask participants to think aloud throughout the session\n• Do NOT help participants when they are stuck — observe and note the problem\n• Take notes on: what users say, what they do, where they hesitate or get confused\n• Record the session if possible (with consent)\n• Keep sessions to 30–60 minutes`,
        actions: ['Evaluate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Evaluate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: 'Evaluate Usability Testing',
        confidence: 'medium',
        isAdapted: true,
        content: `**Evaluation approach:**\n\n1. **Compile findings** — Collect all notes and highlight recurring issues\n2. **Severity rating** — Rate each issue: Critical (blocks use) / Serious (causes significant struggle) / Minor (causes minor annoyance)\n3. **Affinity mapping** — Cluster findings by theme\n4. **Prioritise fixes** — Address critical and serious issues before the next iteration\n\nTip: Upload your test notes or recordings summary and UXORA will help you identify the most important patterns.`,
        actions: ['Complete Development Process'],
      })
    } else if (action === 'Complete Development Process' || action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Testing Phase Complete ✓',
        confidence: 'high',
        content: `Fantastic — you've completed the Testing phase! This marks the end of your Design Thinking cycle.\n\nYou now have:\n• A validated prototype\n• Usability test results\n• A prioritised list of improvements\n\nReady to complete the development process?`,
        actions: ['Complete Development Process'],
      })
    } else if (action === 'Complete Development Process') {
      await completePhase('complete')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to do next in the Testing phase?`,
        actions: ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="testing" phaseLabel="Testing" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
