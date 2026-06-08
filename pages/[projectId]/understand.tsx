import React, { useEffect, useRef, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { downloadQuestionnaire } from '../../components/QuestionnaireCard'
import { usePhase } from '../../lib/usePhase'
import { getQuestionnaire, saveProject } from '../../lib/storage'
import { generatePersonaPptx, generateCustomerJourneyMapPptx } from '../../lib/exportPptx'
import type { ChatEntry } from '../../types/project'
import type { CheckboxItem } from '../../types/project'

const CONTENT_VERSION_DATE = '2026-05-26T08:48:00.000Z'

const PERSONA_FIELDS: CheckboxItem[] = [
  { id: 'basic-data', label: 'Basic data (name, age, role)', checked: true },
  { id: 'goals', label: 'Goals & Needs', checked: true },
  { id: 'pain-points', label: 'Pain Points & Challenges', checked: true },
  { id: 'quote', label: 'Quote or Motto', checked: true },
  { id: 'behaviour', label: 'Behavior & Usage Patterns', checked: false },
  { id: 'motivation', label: 'Motivation & Point of View', checked: false },
  { id: 'context', label: 'User Context', checked: false },
]

const CUSTOMER_JOURNEY_FIELDS: CheckboxItem[] = [
  { id: 'phases', label: 'Customer Phases', checked: true },
  { id: 'touchpoints', label: 'Customer Touchpoints', checked: true },
  { id: 'emotions', label: 'Customer Emotions', checked: true },
  { id: 'pain-points', label: 'Pain Points', checked: true },
  { id: 'stakeholders', label: 'Internal Stakeholders', checked: false },
  { id: 'backend', label: 'Backend Processes', checked: false },
  { id: 'opportunities', label: 'Opportunities for Improvement', checked: false },
]

function getDefaultChecked(fields: CheckboxItem[]): string[] {
  return fields.filter(f => f.checked).map(f => f.id)
}

function buildProjectContext(
  projectName: string,
  answers: Record<string, string | string[]> | null,
  researchResults?: { research?: string; competitors?: string },
): string {
  const parts: string[] = []
  if (projectName) parts.push(`Product name: ${projectName}`)
  if (answers) {
    const str = (key: string) => typeof answers[key] === 'string' ? (answers[key] as string).trim() : ''
    if (str('summary')) parts.push(`Product summary: ${str('summary')}`)
    if (str('problems')) parts.push(`Problems to solve: ${str('problems')}`)
    if (str('goals')) parts.push(`Goals: ${str('goals')}`)
    const tg = answers['targetGroups']
    if (Array.isArray(tg) && tg.length > 0) parts.push(`Target groups: ${tg.join(', ')}`)
    else if (typeof tg === 'string' && tg.trim()) parts.push(`Target groups: ${tg.trim()}`)
  }
  if (researchResults?.research) parts.push(`\n[Existing Research]\n${researchResults.research}`)
  if (researchResults?.competitors) parts.push(`\n[Existing Competitor Analysis]\n${researchResults.competitors}`)
  return parts.join('\n')
}


export default function UnderstandPage() {
  const { project, entries, loading, addEntry, updateEntry, replaceEntries, completePhase, projectId } = usePhase('understand')
  const initialized = useRef(false)
  const [thinking, setThinking] = useState(false)
  const [pendingResearch, setPendingResearch] = useState<'research' | 'competitors' | null>(null)
  const [pendingCompetitors, setPendingCompetitors] = useState<{ name: string; url: string; description: string }[]>([])
  const [templateType, setTemplateType] = useState<'personas' | 'customer-journey-maps' | null>(null)
  const [selectedFields, setSelectedFields] = useState<string[]>([])

  // ─── Init ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (loading || !projectId) return

    if (initialized.current) return
    initialized.current = true

    const isStale = entries.length > 0 && entries.every(e => e.createdAt < CONTENT_VERSION_DATE)
    const needsInit = isStale || entries.length === 0
    if (!needsInit) return

    getQuestionnaire(projectId).then(async (answers) => {
      const regulations = typeof answers?.compliance === 'string' ? answers.compliance.trim() : ''
      const newEntries: Omit<ChatEntry, 'id' | 'createdAt'>[] = []

      if (regulations) {
        newEntries.push({
          role: 'assistant',
          heading: '⚠️ Regulations detected',
          isAdapted: true,
          content: `You mentioned the following regulations in your project setup:\n\n> **${regulations}**\n\nPlease make sure to address these already in the **Understand phase** — research them early so they can shape your design decisions from the start.\n\nWould you like UXORA to research these regulations for you and give you a summary of the most important things to know?`,
          actions: ['Research Regulations for Me', 'I will handle it myself'],
        })
      }

      newEntries.push({
        role: 'assistant',
        heading: '🔍 Understand',
        isAdapted: true,
        content: `In the Understand phase, you will research your users and their context in depth.\n\nThe goal is to develop a genuine understanding of who you are designing for — their needs, problems, and behaviours — before jumping to solutions.\n\nHow would you like to proceed?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })

      await replaceEntries(newEntries)
    })
  }, [loading, projectId, project])

  // ─── Action handler ─────────────────────────────────────────────────────────

  async function runResearch() {
    await addEntry({
      role: 'assistant',
      heading: '🔬 Research',
      content: `To create a useful research report, I need a few more details.

Please tell me (you can answer all in one message):
• **Who are your target users?** (e.g., "freelance designers aged 25–35", "small business owners")
• **What market or industry?** (e.g., "B2B SaaS productivity tools", "consumer health app")
• **Any specific focus areas?** (e.g., "pain points around invoicing", "regulatory landscape", "price sensitivity")

Just type your answers and I'll start the research right away.`,
      actions: [],
    })
    setPendingResearch('research')
  }

  async function runCompetitorAnalysis() {
    setPendingCompetitors([])
    await addEntry({
      role: 'assistant',
      heading: '🔭 Competitor Analysis',
      content: `To find the most relevant competitors, I need a bit more context.

Please tell me (you can answer all in one message):
• **What market or industry should I focus on?** (e.g., "project management tools for remote teams")
• **Any known competitors?** (e.g., "we know about Notion and Asana but want more")
• **Geographic focus?** (e.g., "global", "Europe only", "US market")

Just type your answers and I'll start searching right away.`,
      actions: [],
    })
    setPendingResearch('competitors')
  }

  function handleDownloadReport(entry: ChatEntry) {
    if (!entry.researchContent) return
    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:800px;height:1px;border:none;'
    document.body.appendChild(iframe)
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) { document.body.removeChild(iframe); return }
    doc.open()
    doc.write(entry.researchContent)
    doc.close()
    setTimeout(() => {
      iframe.contentWindow?.print()
      setTimeout(() => { try { document.body.removeChild(iframe) } catch {} }, 1000)
    }, 400)
  }

  async function handleGenerateTemplate(selectedIds: string[]) {
    const fields = selectedIds.length > 0 ? selectedIds : selectedFields
    setSelectedFields(fields)
    await addEntry({ role: 'user', content: 'Generate template' })

    if (templateType === 'personas') {
      generatePersonaPptx(fields)
      await addEntry({
        role: 'assistant',
        heading: '👤 Persona Template downloaded',
        content: `Your persona template has been downloaded as **Persona_Template.pptx** (landscape format).\n\nOpen it in PowerPoint, Keynote, or Google Slides to fill in your persona details.\n\nIf you'd like pre-filled personas generated from your research, use "Generate personas from input" instead.`,
        actions: ['Generate personas from input', 'Create Customer Journey Map', 'Complete User Research'],
      })
    } else if (templateType === 'customer-journey-maps') {
      generateCustomerJourneyMapPptx(fields)
      await addEntry({
        role: 'assistant',
        heading: '🧭 Customer Journey Map Template downloaded',
        content: `Your customer journey map template has been downloaded as **CustomerJourneyMap_Template.pptx** (landscape format).\n\nFill in each phase column with the relevant touchpoints, emotions, pain points, and opportunities.`,
        actions: ['Complete User Research'],
      })
    }
  }

  async function callUnderstandPersonasAPI() {
    setThinking(true)
    try {
      const context = buildProjectContext(project?.name ?? '', null, project?.researchResults)
      const res = await fetch('/api/define', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'personas',
          userInput: 'Generate personas based on the research and project context',
          projectContext: context,
          selectedFields: selectedFields.length > 0 ? selectedFields : getDefaultChecked(PERSONA_FIELDS),
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      const data = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading ?? '👤 Personas',
        content: data.content ?? '',
        isOutcome: true,
        actions: ['Create Customer Journey Map', 'Complete User Research'],
      })
    } catch (err) {
      await addEntry({
        role: 'assistant',
        heading: '⚠️ Could not generate personas',
        content: `There was an error generating personas. Please check your API configuration or try again.\n\n${err instanceof Error ? err.message : String(err)}`,
        actions: ['Create Customer Journey Map', 'Complete User Research'],
      })
    } finally {
      setThinking(false)
    }
  }

  async function handleAction(action: string, files: File[] = []) {
    void files // file uploads reserved for future use

    // Handle checkbox template generation (sent as "__checkbox:ActionName:id1,id2,...")
    if (action.startsWith('__checkbox:')) {
      const parts = action.split(':')
      const checkboxAction = parts[1]
      const selectedIds = parts[2] ? parts[2].split(',').filter(Boolean) : []
      if (checkboxAction === 'Generate persona template' || checkboxAction === 'Generate CJM template') {
        await handleGenerateTemplate(selectedIds)
        return
      }
      // Other checkbox actions fall through to normal handling
      await handleAction(checkboxAction, files)
      return
    }

    // If user typed a reply to a "need more info" prompt, retry the pending flow with their input
    if (pendingResearch) {
      const type = pendingResearch
      setPendingResearch(null)
      await addEntry({ role: 'user', content: action })
      if (type === 'research') {
        const answers = projectId ? await getQuestionnaire(projectId) : null
        const extra = action
        const context = buildProjectContext(project?.name ?? extra, answers, project?.researchResults) + `\nAdditional context from user: ${extra}`
        const spinnerEntry = await addEntry({ role: 'assistant', loadingSpinner: true, content: '' })
        if (!spinnerEntry) return
        try {
          const res = await fetch('/api/research', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userInput: extra, projectContext: context }),
          })
          if (!res.ok) {
            const text = await res.text()
            await updateEntry(spinnerEntry.id, {
              loadingSpinner: false,
              heading: '⚠️ Research failed',
              content: `The research could not be completed. Please try again.`,
              actions: ['Run new research', 'Complete User Context'],
            })
            return
          }
          const data = await res.json() as { heading: string; content: string; htmlContent: string }
          await updateEntry(spinnerEntry.id, {
            loadingSpinner: false,
            heading: data.heading,
            content: data.content,
            reportType: 'research',
            researchContent: data.htmlContent,
            isOutcome: true,
            actions: ['Competitor Analysis', 'Complete User Context'],
          })
          if (project) {
            await saveProject({
              ...project,
              updatedAt: new Date().toISOString(),
              researchResults: {
                ...project.researchResults,
                research: data.content,
                researchHtml: data.htmlContent,
                updatedAt: new Date().toISOString(),
              },
            })
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error'
          await updateEntry(spinnerEntry.id, {
            loadingSpinner: false,
            heading: '⚠️ Research failed',
            content: `Could not connect to the AI service. Please check that the AI is running and try again.`,
            actions: ['Run new research', 'Complete User Context'],
          })
        }
        return
      }
      if (type === 'competitors') {
        setPendingCompetitors([])
        const answers = projectId ? await getQuestionnaire(projectId) : null
        const extra = action
        const context = buildProjectContext(project?.name ?? extra, answers, project?.researchResults) + `\nAdditional context from user: ${extra}`
        const spinnerEntry = await addEntry({ role: 'assistant', loadingSpinner: true, content: '' })
        if (!spinnerEntry) return
        try {
          const listRes = await fetch('/api/competitive-analysis', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userInput: extra, projectContext: context, generateFull: false }),
          })
          if (!listRes.ok) {
            const text = await listRes.text()
            await updateEntry(spinnerEntry.id, {
              loadingSpinner: false,
              heading: '⚠️ Competitor analysis failed',
              content: `The competitor analysis could not be completed. Please try again.`,
              actions: ['Run new competitor analysis', 'Complete User Context'],
            })
            return
          }
          const listData = await listRes.json() as { heading: string; intro: string; competitors: { name: string; url: string; description: string }[]; disclaimer: string }
          await updateEntry(spinnerEntry.id, {
            loadingSpinner: false,
            heading: listData.heading,
            content: listData.intro,
            competitorLinks: listData.competitors,
            competitorLinksIntro: listData.intro,
            competitorLinksDisclaimer: listData.disclaimer,
            isOutcome: true,
            actions: ['Run full competitor analysis', 'Complete User Context'],
          })
          setPendingCompetitors(listData.competitors)
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error'
          await updateEntry(spinnerEntry.id, {
            loadingSpinner: false,
            heading: '⚠️ Competitor analysis failed',
            content: `Could not connect to the AI service. Please check that the AI is running and try again.`,
            actions: ['Run new competitor analysis', 'Complete User Context'],
          })
        }
        return
      }
    }

    await addEntry({ role: 'user', content: action })

    if (action === 'Research Regulations for Me') {
      const answers = projectId ? await getQuestionnaire(projectId) : null
      const regulations = typeof answers?.compliance === 'string' ? answers.compliance.trim() : 'the specified regulations'
      await addEntry({
        role: 'assistant',
        heading: '📋 Regulations Summary',
        content: `Here is a summary of what you need to know about **${regulations}** for your project:\n\n**What it means for your product**\nRegulations like these define how you collect, store, process, and protect user data and system access. Non-compliance can result in fines, blocked launches, or legal liability.\n\n**Key areas to check early**\n• **Data minimisation** — Only collect data you genuinely need\n• **User consent** — Make consent clear, granular, and revocable\n• **Data storage & retention** — Know where data is stored and for how long\n• **Access control** — Who can see what data, and why\n• **Breach notification** — Have a plan for when something goes wrong\n• **Third-party processors** — Any vendor you use must also comply\n\n**Recommended next steps**\n1. Include a compliance review in your research plan\n2. Involve a legal or DPO contact early (if applicable)\n3. Document your compliance decisions as you go\n\n💡 *This is a general summary. Always verify specific requirements with a qualified expert.*`,
        actions: ['Include Compliance in Research Plan', 'Understand Users', 'Complete Phase'],
      })
    } else if (action === 'I will handle it myself') {
      await addEntry({
        role: 'assistant',
        heading: 'Got it',
        content: `No problem — just make sure to revisit regulations before moving into the Design phase.\n\nHow would you like to proceed?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Include Compliance in Research Plan') {
      await addEntry({
        role: 'assistant',
        heading: 'Added to Research Plan',
        content: `✓ Compliance research has been added to your Understand phase plan.\n\nReady to continue?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })

    // Understand Users
    } else if (action === 'Understand Users') {
      await addEntry({
        role: 'assistant',
        heading: '👥 Understand Users',
        content: `Let's start! 🏁 Since you want to develop your product in a user-centric way, it is essential to know and understand the user and their needs. Products are often developed based on assumptions and conjectures that frequently fail to reflect reality. Therefore, it is crucial to speak directly with your future users — ideally as early as possible.

⏱️ Allow several weeks for the preparation, execution, and evaluation phases if you wish to interact with your users in person.

**🎯 Results**
• Experience level
• Wishes and needs
• Current challenges
• Current pain points
• User behaviour and approaches
• Generally relevant information on the topic

The first step involves establishing contact with the user. This can be done either in person through interviews or anonymously via surveys.`,
        learnMoreActions: ['Contextual Interviews', 'Diary Studies', 'Survey / Questionnaire'],
        actions: ['Create User Interviews', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Contextual Interviews') {
      await addEntry({
        role: 'assistant',
        heading: '🎙️ Contextual Interviews',
        content: `A contextual interview combines observation and conversation. You visit users in their real environment — their home, workplace, or wherever they use the product — and watch them perform tasks while asking questions.\n\n**Why it works**\nYou discover what users actually do, not just what they say they do. Hidden pain points and workarounds become visible.\n\n**When to use it**\nEarly in the Understand phase, before you have formed strong assumptions.\n\n**How to run one**\n• Schedule 60–90 min sessions with 5–8 participants\n• Observe first, ask questions to clarify what you see\n• Record with permission; take notes on context and environment\n• Debrief immediately after each session`,
        isOutcome: true,
        learnMoreActions: ['Diary Studies', 'Survey / Questionnaire'],
        actions: ['Create User Interviews', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Diary Studies') {
      await addEntry({
        role: 'assistant',
        heading: '📓 Diary Studies',
        content: `A diary study asks participants to document their experiences, thoughts, and behaviours over a period of time — typically one to four weeks.\n\n**Why it works**\nCaptures in-the-moment experiences that are hard to recall in a single interview. Great for understanding habits and patterns over time.\n\n**When to use it**\nWhen your product is used repeatedly or when behaviour changes across days or contexts.\n\n**How to run one**\n• Give participants a structured template (daily or event-triggered)\n• Keep entries short — 5 to 10 minutes per entry\n• Check in weekly to keep engagement high\n• Analyse patterns across entries at the end`,
        isOutcome: true,
        learnMoreActions: ['Contextual Interviews', 'Survey / Questionnaire'],
        actions: ['Create User Interviews', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Survey / Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: '📊 Survey / Questionnaire',
        content: `A survey lets you collect structured data from a larger group of users quickly and anonymously.\n\n**Why it works**\nGives you quantitative signals across many respondents. Good for validating patterns found in qualitative research.\n\n**When to use it**\nAfter you have an initial hypothesis to test, or when you need to understand the scale of a problem.\n\n**How to run one**\n• Keep it under 10 minutes — response rates drop sharply beyond that\n• Mix closed questions (rating scales, multiple choice) with one or two open fields\n• Aim for at least 30–50 responses for meaningful patterns\n• Distribute via your target channels — email, social, community groups`,
        isOutcome: true,
        learnMoreActions: ['Contextual Interviews', 'Diary Studies'],
        actions: ['Create User Interviews', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Create User Interviews' || action === 'Create User Interviews →') {
      await addEntry({
        role: 'assistant',
        heading: '📋 User Interview Guide',
        content: `ℹ️ **This is a generic interview guide template.** The questions below are a starting point — adapt them to your specific project, user group, and research goals before conducting your interviews.\n\nBased on what you've set up in this project, some questions may already be more relevant than others. Add, remove, or rephrase as needed.`,
        actions: ['Show questionnaire'],
      })
    } else if (action === 'Show questionnaire') {
      await addEntry({ role: 'assistant', showQuestionnaire: true, content: '' })

    // Usage Context & Research
    } else if (action === 'Understand Usage Context' || action === 'Complete User Context') {
      await addEntry({
        role: 'assistant',
        heading: '🗺️ Understand Usage Context',
        content: `Understanding the usage context means researching the environment, situation, and circumstances in which your product will be used.`,
        learnMoreActions: ['Contextual Observation', 'Competitor Analysis', 'Market Research'],
        actions: ['Start Research', 'Complete Phase'],
      })
    } else if (action === 'Contextual Observation') {
      await addEntry({
        role: 'assistant',
        heading: '👁️ Contextual Observation',
        content: `Contextual observation means watching users interact with a product, service, or environment without interrupting them.\n\n**Why it works**\nPeople do not always do what they say. Observation captures real behaviour, workarounds, and friction that users have normalised.\n\n**When to use it**\nEarly on, to discover problems you have not thought to ask about yet.\n\n**How to run it**\n• Identify two to four representative settings where usage happens\n• Observe without commenting — take notes on what, how, and when\n• Note hesitations, errors, and moments of confusion\n• Follow up with a short debrief interview after observing`,
        isOutcome: true,
        learnMoreActions: ['Competitor Analysis', 'Market Research'],
        actions: ['Start Research', 'Complete Phase'],
      })
    } else if (action === 'Market Research') {
      await addEntry({
        role: 'assistant',
        heading: '📈 Market Research',
        content: `Market research gives you a quantitative and trend-based picture of the space your product will enter.\n\n**Why it works**\nIt validates that the problem is real at scale and reveals how user expectations are shifting.\n\n**When to use it**\nAlongside qualitative research to add hard data to your observations.\n\n**How to run it**\n• Review industry reports and trend publications\n• Analyse search trends (Google Trends, keyword tools)\n• Look at market size and growth rate estimates\n• Study demographic and behavioural data for your target segment`,
        isOutcome: true,
        learnMoreActions: ['Contextual Observation', 'Competitor Analysis'],
        actions: ['Start Research', 'Complete Phase'],
      })

    // ─── Research flow ──────────────────────────────────────────────────────────
    } else if (action === 'Start Research') {
      // Re-run confirmation
      if (project?.researchResults?.research) {
        await addEntry({
          role: 'assistant',
          heading: '🔬 Research already exists',
          content: 'You already have a research report from a previous run. Would you like to generate a new one? This will replace the existing report.',
          actions: ['Run new research', 'Keep existing research'],
        })
        return
      }
      await runResearch()

    } else if (action === 'Run new research') {
      await runResearch()

    } else if (action === 'Keep existing research') {
      await addEntry({
        role: 'assistant',
        heading: '🔬 Research',
        content: project?.researchResults?.research ?? '',
        reportType: 'research',
        researchContent: project?.researchResults?.researchHtml ?? '',
        isOutcome: true,
        actions: ['Competitor Analysis', 'Complete User Context'],
      })

    // ─── Competitor Analysis flow ────────────────────────────────────────────
    } else if (action === 'Competitor Analysis') {
      // Re-run confirmation if analysis already exists
      if (project?.researchResults?.competitors) {
        await addEntry({
          role: 'assistant',
          heading: '🔭 Competitor Analysis already exists',
          content: 'You already have a competitor analysis from a previous run. Would you like to generate a new one? This will replace the existing analysis.',
          actions: ['Run new competitor analysis', 'Keep existing analysis'],
        })
        return
      }
      await runCompetitorAnalysis()

    } else if (action === 'Run new competitor analysis') {
      await runCompetitorAnalysis()

    } else if (action === 'Keep existing analysis') {
      await addEntry({
        role: 'assistant',
        heading: '🔭 Competitor Analysis',
        content: project?.researchResults?.competitors ?? '',
        reportType: 'competitors',
        researchContent: project?.researchResults?.competitorsHtml ?? '',
        isOutcome: true,
        actions: ['Complete User Context'],
      })

    } else if (action === 'Run full competitor analysis') {
      const answers = projectId ? await getQuestionnaire(projectId) : null
      const projectName = project?.name ?? ''
      const context = buildProjectContext(projectName, answers, project?.researchResults)
      const spinnerEntry = await addEntry({ role: 'assistant', loadingSpinner: true, content: '' })
      if (!spinnerEntry) return

      try {
        const res = await fetch('/api/competitive-analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userInput: projectName,
            projectContext: context,
            generateFull: true,
            competitors: pendingCompetitors,
          }),
        })
        if (!res.ok) {
          const text = await res.text()
          await updateEntry(spinnerEntry.id, {
            loadingSpinner: false,
            heading: '⚠️ Analysis failed',
            content: `The competitor analysis could not be completed. Please try again.`,
            actions: ['Run new competitor analysis', 'Complete User Context'],
          })
          return
        }
        const data = await res.json() as { heading: string; content: string; htmlContent: string }
        await updateEntry(spinnerEntry.id, {
          loadingSpinner: false,
          heading: data.heading,
          content: data.content,
          reportType: 'competitors',
          researchContent: data.htmlContent,
          isOutcome: true,
          actions: ['Complete User Context'],
        })
        if (project) {
          await saveProject({
            ...project,
            updatedAt: new Date().toISOString(),
            researchResults: {
              ...project.researchResults,
              competitors: data.content,
              competitorsHtml: data.htmlContent,
              updatedAt: new Date().toISOString(),
            },
          })
        }
        setPendingCompetitors([])
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        await updateEntry(spinnerEntry.id, {
          loadingSpinner: false,
          heading: '⚠️ Analysis failed',
          content: `Could not connect to the AI service. Please check that the AI is running and try again.`,
          actions: ['Run new competitor analysis', 'Complete User Context'],
        })
      }

    // User interview flows
    } else if (action === 'Conduct User Interview') {
      await addEntry({
        role: 'assistant',
        heading: '🎤 Conduct User Interview',
        content: `You have already gotten in touch with your future users and chosen your interview approach. Before you start the actual conversation, make sure you are well prepared.

**📋 Preparation**

1. Set an approximate duration for your conversation. **1 hour** is suitable for asking the most important questions while keeping the participant's attention.

2. Make sure that access to surveys works if you want to use them during the session.

3. Prepare consent forms if you want to record the conversation.

4. Think about the place or location where you want to conduct the interview — whether remote or on-site.

5. Prepare your interview guide, note templates, and any stimuli or prototypes you want to show.

6. If necessary, get a note-taker so you can fully focus on conducting the conversation.

---

✅ Final preparations made? Then **good luck!** 🤞

💡 Need more assistance with a specific step? Use the input field to ask.`,
        actions: ['Analyse User Interviews', 'Understand Usage Context', 'Complete User Research'],
        isOutcome: true,
      })
    } else if (action === 'Analyse User Interviews') {
      await addEntry({
        role: 'assistant',
        heading: '📊 Analyse User Interviews',
        content: `Now that you have spoken with your future users, you can evaluate your results. There are various effective methods for analysing qualitative interview data.

It is often a good idea to start by **clustering and categorising** what you heard. This helps you identify patterns and themes more quickly. However, you can also start directly with creating your analysis artefacts.

**⭐ Recommended Methods**
• Affinity Clustering
• User Journey Mapping
• Empathy Mapping

💾 Upload your results or notes here to be able to access insights at a later stage.`,
        learnMoreActions: ['Affinity Clustering', 'User Journey Mapping', 'Empathy Mapping'],
        actions: ['Complete User Research'],
        isOutcome: true,
      })
    } else if (action === 'Complete User Research') {
      await addEntry({
        role: 'assistant',
        heading: '🎯 Complete User Research',
        content: `Before wrapping up, take a moment for final reflection on your findings:

• **Which results surprised you?**
• **Where are there major differences between the user groups?**
• **Where are the biggest pain points?**

Such insights are important later in product development and heavily influence the success of your product. Document them carefully — they will guide your decisions in the Define and Ideation phases.`,
        actions: ['Understand Usage Context', 'Complete Phase'],
        isOutcome: true,
      })

    // Analysis method cards
    } else if (action === 'Affinity Clustering') {
      await addEntry({
        role: 'assistant',
        heading: '🗂️ Affinity Clustering',
        content: `Affinity Clustering helps you organise large amounts of qualitative interview data into meaningful thematic groups.\n\n**Why it works**\nClustering reveals patterns that would otherwise be invisible across dozens of observations.\n\n**How to run it**\n• Write each observation on a separate card\n• Group related cards — let patterns emerge naturally\n• Label each cluster with a clear theme\n• Look for clusters appearing across many participants — these are your strongest signals`,
        isOutcome: true,
        learnMoreActions: ['User Journey Mapping', 'Empathy Mapping'],
        actions: ['Complete User Research'],
      })
    } else if (action === 'User Journey Mapping') {
      await addEntry({
        role: 'assistant',
        heading: '🗺️ User Journey Mapping',
        content: `A User Journey Map visualises the steps a user takes to accomplish a goal — including thoughts, feelings, and pain points at each stage.\n\n**Why it works**\nTransforms raw data into a narrative the whole team can understand.\n\n**How to run it**\n• Define a specific scenario (e.g. "first-time onboarding")\n• List stages: Awareness → Discovery → Onboarding → Regular Use\n• For each stage: what does the user do, think, feel, what pain points exist?\n• Mark moments of highest friction — these are your design opportunities`,
        isOutcome: true,
        learnMoreActions: ['Affinity Clustering', 'Empathy Mapping'],
        actions: ['Complete User Research'],
      })
    } else if (action === 'Empathy Mapping') {
      await addEntry({
        role: 'assistant',
        heading: '🤝 Empathy Mapping',
        content: `An Empathy Map captures what a user says, thinks, does, and feels.\n\n**Why it works**\nBridges the gap between raw data and actionable insight. Makes it easy to step into the user's perspective.\n\n**How to run it**\n• Create one empathy map per user type\n• Fill in four quadrants: **Says** / **Thinks** / **Does** / **Feels**\n• Add **Pains** and **Gains** at the bottom\n• Use direct quotes from interviews wherever possible`,
        isOutcome: true,
        learnMoreActions: ['Affinity Clustering', 'User Journey Mapping'],
        actions: ['Complete User Research'],
      })
    } else if (action === 'Create Personas') {
      setTemplateType('personas')
      setSelectedFields(getDefaultChecked(PERSONA_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '👤 Create Personas',
        content: `A persona is a semi-fictional representation of your ideal user, built from research data.\n\nYou have two options:\n• **Generate a blank template** — download a PPTX template to fill in yourself\n• **Generate personas from your input** — I'll create pre-filled personas based on your research and interviews`,
        checkboxList: PERSONA_FIELDS,
        checkboxAction: 'Generate persona template',
        actions: ['Generate personas from input'],
      })
    } else if (action === 'Generate persona template') {
      // handled via handleGenerateTemplate below — checkboxAction triggers it
    } else if (action === 'Generate personas from input') {
      await addEntry({ role: 'user', content: 'Generate personas from input' })
      await callUnderstandPersonasAPI()
    } else if (action === 'Create Customer Journey Map') {
      setTemplateType('customer-journey-maps')
      setSelectedFields(getDefaultChecked(CUSTOMER_JOURNEY_FIELDS))
      await addEntry({
        role: 'assistant',
        heading: '🧭 Create Customer Journey Map',
        content: `A Customer Journey Map shows the end-to-end experience of your user from first awareness to long-term use.\n\nSelect the fields you want to include in your template:`,
        checkboxList: CUSTOMER_JOURNEY_FIELDS,
        checkboxAction: 'Generate CJM template',
        actions: ['Complete User Research'],
      })

    // Phase completion
    } else if (action === 'Complete Phase' || action === 'Complete Understanding' || action === 'Complete Understand') {
      await addEntry({ role: 'user', content: 'Complete Phase' })

      // Determine next phase dynamically
      const phaseList = project?.phases ?? []
      const understandIdx = phaseList.findIndex(p => p.id === 'understand')
      const next = understandIdx >= 0
        ? phaseList.slice(understandIdx + 1).find(p => p.status !== 'done')
        : undefined
      const nextLabel = next?.label ?? 'Define'

      // Build rich summary with specific artifact types
      const allArtifacts = entries.filter(e => e.researchContent && e.researchLabel)
      const interviewQ = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('interview')).slice(-1)[0]
      const userResearch = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('research')).slice(-1)[0]
      const personaTemplate = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
      const personas = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && !e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
      const journeyMap = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('journey') || e.researchLabel?.toLowerCase().includes('customer')).slice(-1)[0]
      const competitorEntry = entries.filter(e => e.competitorLinks && e.competitorLinks.length > 0).slice(-1)[0]

      const artifacts = [interviewQ, userResearch, personaTemplate, personas, journeyMap].filter((x): x is NonNullable<typeof x> => !!x)

      const summaryLines: string[] = [
        `Great! You now know your future users and their natural environment. All open questions are clarified.`,
        ``,
      ]
      if (artifacts.length > 0) {
        summaryLines.push(`**📎 Created in this phase**`)
        artifacts.forEach(e => summaryLines.push(`• 📄 ${e.researchLabel}`))
        summaryLines.push(``)
      }
      if (competitorEntry?.competitorLinks?.length) {
        summaryLines.push(`**🏢 Identified competitors (${competitorEntry.competitorLinks.length})**`)
        competitorEntry.competitorLinks.slice(0, 4).forEach(c => summaryLines.push(`• ${c.name}`))
        summaryLines.push(``)
      }
      summaryLines.push(`Ready to move on to the ${nextLabel} phase?`)

      const summaryArtifacts = artifacts.filter(e => e.researchContent).map(e => ({
        heading: e.heading ?? e.researchLabel ?? 'File',
        researchContent: e.researchContent!,
        researchLabel: e.researchLabel!,
      }))

      await addEntry({
        role: 'assistant',
        heading: '🔍 Understand — complete',
        content: summaryLines.join('\n'),
        isOutcome: true,
        summarySectionArtifacts: summaryArtifacts.length > 0 ? summaryArtifacts : undefined,
        actions: [`Start ${nextLabel} Phase`],
      })
      completePhase().catch(console.error)

    } else if (/^Start .+ Phase$/.test(action)) {
      // "Start Define Phase", "Start Ideation Phase", etc. — navigate without adding a chat message
      const phaseLabel = action.replace('Start ', '').replace(' Phase', '').toLowerCase() as import('../../types/project').PhaseId
      await completePhase(phaseLabel)

    // Fallback for free-text input
    } else {
      await addEntry({
        role: 'assistant',
        heading: '⚠️ AI chat unavailable',
        content: `The AI chat feature requires an API connection that is not yet configured.\n\nUse the action buttons above to navigate through the phase, or set up a free Groq API key in \`.env.local\` to enable full AI support.`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })
    }
  }

  // ─── Thinking dots ──────────────────────────────────────────────────────────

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

  // ─── Render ─────────────────────────────────────────────────────────────────

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
      Loading…
    </div>
  )

  return (
    <PhaseLayout
      phaseId="understand"
      phaseLabel="Understand"
      projectName={project?.name}
      onSend={(text, files) => handleAction(text, files)}
      inputDisabled={thinking}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} onDownloadReport={handleDownloadReport} />
      ))}
      {thinking && <ThinkingDots />}
    </PhaseLayout>
  )
}
