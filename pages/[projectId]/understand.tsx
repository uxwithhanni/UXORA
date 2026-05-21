import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function UnderstandPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('understand')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Understand',
        confidence: 'low',
        isAdapted: true,
        content: `In the Understand phase, you will research your users and their context in depth.\n\nThe goal is to develop a genuine understanding of who you are designing for — their needs, problems, and behaviours — before jumping to solutions.\n\nHow would you like to proceed?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Understand Users') {
      await addEntry({
        role: 'assistant',
        heading: 'Understand Users',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended methods for your project:**\n\n• **Contextual Interviews** — Observe and interview users in their natural environment\n• **Diary Studies** — Ask users to document their experiences over time\n• **Survey / Questionnaire** — Gather quantitative data from a larger group\n\nWould you like to explore these methods in more detail, or jump straight to creating user interview questions?`,
        actions: ['Explain Contextual Interviews', 'Create User Interviews', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Create User Interviews' || action === 'Create User Interviews →') {
      await addEntry({
        role: 'assistant',
        heading: 'User Interview Questionnaire',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here is a generated user interview questionnaire for your project:\n\n**Context & Background**\n1. Can you walk me through a typical day in your work/life?\n2. How long have you been doing [relevant activity]?\n\n**Current Challenges & Pain Points**\n3. What are the biggest frustrations you face with [topic]?\n4. When did you last encounter this problem? What happened?\n\n**Workflows & Decision-Making**\n5. How do you currently handle [task]? Walk me through it step by step.\n6. Who else is involved in this process?\n\n**Wishes, Needs & Expectations**\n7. What would your ideal solution look like?\n8. What is the most important thing a solution must do for you?\n\n**Closing**\n9. Is there anything else you'd like to share that we haven't covered?\n10. Do you know anyone else we should talk to?`,
        actions: ['Download as PDF', 'Customise Questionnaire', 'Moderate User Interview', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Understand Usage Context') {
      await addEntry({
        role: 'assistant',
        heading: 'Understand Usage Context',
        confidence: 'medium',
        isAdapted: true,
        content: `Understanding the usage context means researching the environment, situation, and circumstances in which your product will be used.\n\n**Recommended methods:**\n• **Contextual observation** — observe users in their natural environment\n• **Competitor analysis** — understand what already exists\n• **Market research** — understand trends and user expectations\n\nWould you like to start with research?`,
        actions: ['Start Research', 'Explain Methods', 'Complete Phase'],
      })
    } else if (action === 'Start Research') {
      await addEntry({
        role: 'assistant',
        heading: 'Research',
        confidence: 'medium',
        isAdapted: true,
        content: `I've prepared an initial research summary based on your project context:\n\n**Key Trends**\n• Users increasingly expect personalised, step-by-step guidance in complex workflows\n• AI-assisted tools reduce cognitive load for non-experts\n• PDF export and offline access are highly valued in professional tools\n\n**Competitive Landscape**\nNo direct AI design thinking coach currently on the market. Adjacent products include Miro (collaboration), Notion (documentation), and various UX bootcamp platforms.\n\nTip: Upload any research documents you already have — UXORA will incorporate them into the analysis.`,
        actions: ['Generate Competitive Analysis', 'Download Research', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Phase Complete ✓',
        confidence: 'high',
        content: `Excellent work completing the Understand phase! Here is a summary of what was covered:\n\n• User interview questionnaire created\n• Usage context research completed\n• Competitive landscape analysed\n\nYou're now ready to move on to the Define phase, where you'll synthesise your findings into personas, user journeys, and problem statements.`,
        actions: ['Start Define Phase'],
      })
    } else if (action === 'Start Define Phase') {
      await completePhase('define')
    } else if (action === 'Download as PDF') {
      await addEntry({
        role: 'assistant',
        heading: 'Download Ready',
        confidence: 'high',
        content: `Your document is ready. Use Ctrl/Cmd + P to save this page as a PDF, or the full version will provide a direct download button.`,
        actions: ['Moderate User Interview', 'Understand Usage Context', 'Complete Phase'],
      })
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you for that input. What would you like to do next?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="understand"
      phaseLabel="Understand"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
