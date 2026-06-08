import React, { useEffect, useMemo, useRef, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'
import { readApiError } from '../../lib/apiError'
import type { ConceptSheetAnswers, DesignQuestionnaireAnswers } from '../../types/project'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'
import type { GenerateDesignResponse } from '../api/generate-design'

const CONTENT_VERSION_DATE = '2026-05-25T12:00:00.000Z'

const DEFAULT_ACTIONS = ['Describe idea', 'Define features', 'Create designs', 'Complete Design']
const IDEA_METHODS = ['Concept sheets', 'Value Proposition Canvas', 'Storytelling', 'Personas']
const FEATURE_METHODS = ['Card Sorting', 'MoSCoW Method', 'Impact/Effort Matrix', 'Kano Model', 'Tree Testing', 'User Flow Mapping', 'Task Flows', 'Journey Mapping', 'Content Mapping', 'Storyboard & Scenarios']
const DESIGN_STAGE_METHODS = ['Scribbles', 'Wireframes', 'Mock ups']

const METHOD_DETAILS: Record<string, { heading: string; content: string }> = {
  'Concept sheets': {
    heading: '🧾 Concept sheets',
    content: `A concept sheet documents your product idea in a structured one-pager: target users, problem, solution, key features, and success metrics.\n\n• Use it as a communication tool with stakeholders\n• Keep it to 1–2 pages\n• Update it as your concept evolves`,
  },
  'Value Proposition Canvas': {
    heading: '🧩 Value Proposition Canvas',
    content: `Maps the fit between your product (value map) and your customer (customer profile).\n\n• Customer profile: jobs, pains, gains\n• Value map: products/services, pain relievers, gain creators\n• Goal: find where your offering matches customer needs`,
  },
  Storytelling: {
    heading: '📖 Storytelling',
    content: `Wrap your product concept in a narrative: who is the user, what is their struggle, how does your product help?\n\n• Makes abstract ideas concrete\n• Builds empathy with stakeholders\n• A good story has a hero (user), a conflict (problem), and a resolution (your product)`,
  },
  Personas: {
    heading: '👤 Personas',
    content: `Fictional user archetypes representing your key user groups.\n\n• Name, photo, demographics, goals, frustrations\n• Grounded in real research\n• Used to keep design decisions user-centered`,
  },
  'Card Sorting': {
    heading: '🗂️ Card Sorting',
    content: `Participants group content cards into categories. Reveals user mental models for navigation.\n\n• Open card sort: users create their own groups\n• Closed card sort: users sort into predefined categories\n• Run 15–20 participants for reliable patterns`,
  },
  'MoSCoW Method': {
    heading: '🧭 MoSCoW Method',
    content: `Prioritise features into: **M**ust have, **S**hould have, **C**ould have, **W**on't have (this time).\n\n• Forces tough conversations about scope\n• Must haves should be ≤60% of effort\n• Revisit each sprint or milestone`,
  },
  'Impact/Effort Matrix': {
    heading: '⚖️ Impact/Effort Matrix',
    content: `Plot features on a 2×2 grid: Impact (high/low) vs Effort (high/low).\n\n• Quick wins: high impact, low effort → do first\n• Big bets: high impact, high effort → plan carefully\n• Fill-ins: low impact, low effort → if time allows\n• Money pit: low impact, high effort → avoid`,
  },
  'Kano Model': {
    heading: '📈 Kano Model',
    content: `Classifies features by user satisfaction:\n\n• Basic (must-be): expected, absence causes dissatisfaction\n• Performance: more is better\n• Excitement (delighters): unexpected, drive loyalty\n• Survey users with functional/dysfunctional question pairs`,
  },
  'Tree Testing': {
    heading: '🌳 Tree Testing',
    content: `Tests navigation structure without visual design — users find items in a text-only hierarchy.\n\n• Validates information architecture\n• Run before investing in wireframes\n• Tools: Optimal Workshop, Maze`,
  },
  'User Flow Mapping': {
    heading: '🗺️ User Flow Mapping',
    content: `Diagrams the steps a user takes to complete a task in your product.\n\n• Start with entry points\n• Map decision points and branches\n• Identify dead ends and friction`,
  },
  'Task Flows': {
    heading: '➡️ Task Flows',
    content: `Linear sequences of actions for a single task, without branches.\n\n• Simpler than full user flows\n• Great for onboarding, checkout, or core actions\n• One flow per key task`,
  },
  'Journey Mapping': {
    heading: '🛤️ Journey Mapping',
    content: `Visualises the end-to-end user experience across touchpoints, including emotions.\n\n• Phases, actions, thoughts, feelings, pain points\n• Reveals moments of friction and delight\n• Aligns teams around the user perspective`,
  },
  'Content Mapping': {
    heading: '🧱 Content Mapping',
    content: `Maps what content is needed at each stage of the user journey.\n\n• Ensures the right content at the right moment\n• Links content to user needs and actions\n• Input for IA and wireframing`,
  },
  'Storyboard & Scenarios': {
    heading: '🎬 Storyboard & Scenarios',
    content: `Comic-strip style sketches showing how a user interacts with your product in context.\n\n• Makes abstract concepts tangible\n• Great for pitching ideas to stakeholders\n• Focus on the emotional arc, not just the task steps`,
  },
  Scribbles: {
    heading: '✏️ Scribbles',
    content: `Scribbles are quick, rough, and very simple sketches. The point is not for them to look super nice, but to make ideas visible. They help you communicate ideas better and get a similar understanding within the group. In addition, you can already use simple sketches to get feedback and work on your idea.

**Recommended Tools**
• Pen and Paper
• Whiteboard
• Bierdeckel
• Miro
• Figma
• Concepts App

Do you want me to go into specific tools? No problem! I am happy to help you use methods purposefully and implement them.`,
  },
  Wireframes: {
    heading: '🧱 Wireframes',
    content: `Wireframes are more detailed than scribbles and are already rough drafts of your future product. You can imagine wireframes similarly to a skeleton, which later forms the basis for mockups. They depict structures and arrangements and give you a first sense of how your product might be structured later.

**Recommended Tools**
• Balsamiq
• Miro
• Sketch
• Figma
• Adobe XD

Do you want me to go into specific tools? No problem! I am happy to help you choose and use tools in a targeted way.`,
  },
  'Mock ups': {
    heading: '🎨 Mock ups',
    content: `Mock-ups are realistic representations of your future product and depict the final design. They form the basis for later development, but can also be used well for communication and testing.

**Recommended Tools**
• Figma
• Sketch
• Adobe XD
• Invision

Do you want me to go into specific tools? No problem! I am happy to help you choose and use tools in a targeted way.`,
  },
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatParagraph(value: string) {
  return value.trim() ? `<p>${escapeHtml(value).replace(/\n/g, '<br />')}</p>` : '<p class="empty">—</p>'
}

function formatList(values: string[]) {
  const items = values.map(value => value.trim()).filter(Boolean)
  return items.length > 0 ? `<ul>${items.map(value => `<li>${escapeHtml(value)}</li>`).join('')}</ul>` : '<p class="empty">—</p>'
}

function formatTargetGroups(groups: ConceptSheetAnswers['targetGroups']) {
  const items = groups.filter(group => group.description.trim())
  return items.length > 0
    ? `<ul>${items.map(group => `<li><strong>${escapeHtml(group.type)}:</strong> ${escapeHtml(group.description)}</li>`).join('')}</ul>`
    : '<p class="empty">—</p>'
}

function buildSection(title: string, body: string) {
  return `<section class="section"><h2>${escapeHtml(title.toUpperCase())}</h2>${body}</section>`
}

export function buildConceptSheetHtml(answers: ConceptSheetAnswers) {
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const sections = [
    buildSection('Product summary', formatParagraph(answers.summary)),
    buildSection('Problems to solve', formatParagraph(answers.problems)),
    buildSection('Target groups', formatTargetGroups(answers.targetGroups)),
    buildSection('Needs', formatList(answers.needs)),
    buildSection('Pain points', formatList(answers.painPoints)),
    buildSection('Goals', formatParagraph(answers.goals)),
    buildSection('Core benefit', formatParagraph(answers.coreBenefit)),
    buildSection('Why this solution is better', formatParagraph(answers.betterThan)),
    buildSection('First contact', formatParagraph(answers.firstContact)),
    buildSection('Primary use cases', formatParagraph(answers.primaryUseCases)),
    buildSection('Secondary use cases', formatParagraph(answers.secondaryUseCases)),
    buildSection('Main functions', formatParagraph(answers.mainFunctions)),
    buildSection('Corporate objectives', formatParagraph(answers.corporateObjectives)),
    buildSection('Success metrics (KPIs)', formatParagraph(answers.kpis)),
    buildSection('Technical dependencies', formatParagraph(answers.technicalDependencies)),
    buildSection('Assumptions', formatParagraph(answers.assumptions)),
    buildSection('Risks', formatParagraph(answers.risks)),
  ].join('')

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Concept Sheet</title>
    <style>
      :root {
        color-scheme: dark;
        --background: #0e0f1a;
        --surface: #16182a;
        --surface-soft: #1c1f35;
        --text: #e8eaf0;
        --muted: #aeb4c2;
        --accent: #6c63ff;
        --border: rgba(108, 99, 255, 0.24);
      }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; }
      body {
        font-family: Inter, Arial, sans-serif;
        background: var(--background);
        color: var(--text);
        line-height: 1.6;
        padding: 40px 24px;
      }
      .page { max-width: 980px; margin: 0 auto; }
      .hero, .tip, .section { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; }
      .hero { padding: 28px; margin-bottom: 24px; }
      .hero h1 { margin: 0 0 10px; color: var(--accent); font-size: 2rem; }
      .hero p { margin: 0; color: var(--muted); }
      .product-title { margin-top: 18px; padding: 16px 18px; background: var(--surface-soft); border-radius: 14px; }
      .product-title span { display: block; color: var(--muted); text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.78rem; }
      .product-title strong { display: block; margin-top: 8px; font-size: 1.4rem; color: var(--text); }
      .tip { margin-bottom: 24px; padding: 18px 20px; border-left: 4px solid var(--accent); }
      .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
      .section { padding: 20px; page-break-inside: avoid; }
      .section h2 { margin: 0 0 12px; color: var(--accent); font-size: 0.92rem; letter-spacing: 0.12em; text-transform: uppercase; }
      .section p, .section ul { margin: 0; }
      .section ul { padding-left: 20px; }
      .section li + li { margin-top: 8px; }
      .empty { color: var(--muted); }
      footer { margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--border); color: var(--muted); font-size: 0.92rem; }
      @media print {
        @page { margin: 0.6in; }
        html, body {
          background: #0e0f1a;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        body { padding: 0; }
        .page { max-width: none; }
      }
      @media (max-width: 720px) {
        .grid { grid-template-columns: 1fr; }
      }
    </style>
  </head>
  <body>
    <main class="page">
      <header class="hero">
        <h1>Concept Sheet</h1>
        <p>Generated by UXORA · ${escapeHtml(dateLabel)}</p>
        <div class="product-title">
          <span>Product name / Working title</span>
          <strong>${escapeHtml(answers.productName || 'Untitled concept')}</strong>
        </div>
      </header>
      <section class="tip">
        <strong>Tip</strong>
        <p>Plan concrete next steps to address assumptions and risks, align the team, and keep refining the concept as you learn more.</p>
      </section>
      <section class="grid">
        ${sections}
      </section>
      <footer>Generated by UXORA — AI-powered design thinking coach.</footer>
    </main>
  </body>
</html>`
}

function getMethodContext(action: string) {
  if (IDEA_METHODS.includes(action)) {
    return {
      learnMoreActions: IDEA_METHODS.filter(item => item !== action),
      actions: ['Describe idea', 'Define features', 'Complete Design'],
    }
  }
  if (FEATURE_METHODS.includes(action)) {
    return {
      learnMoreActions: FEATURE_METHODS.filter(item => item !== action),
      actions: ['Create designs', 'Complete Design'],
    }
  }
  if (DESIGN_STAGE_METHODS.includes(action)) {
    return {
      learnMoreActions: DESIGN_STAGE_METHODS.filter(item => item !== action),
      actions: ['Generate design', 'Get design proposals', 'Get inspiration list', 'Complete Design'],
    }
  }
  return {
    learnMoreActions: DESIGN_STAGE_METHODS.filter(item => item !== action),
    actions: ['Generate design', 'Get design proposals', 'Get inspiration list', 'Complete Design'],
  }
}

async function addDefineFeaturesEntry(addEntry: ReturnType<typeof usePhase>['addEntry']) {
  await addEntry({
    role: 'assistant',
    heading: '⚙️ Define features',
    content: `Great! Now you have roughly planned your product. You know your user groups, the biggest pain points, and what goals you want to achieve with your product.

Let's now continue with the features. Think about which features your product should include. Consider which functions make your product unique and provide real added value to your users. But also think about general functions like profile, sign in, or create profile.

Do you have everything you need? Great, then you can now sort your functions and establish interaction paths. This foundation helps you set up the framework for your product.

**Recommended methods**
• Card sorting
• MoSCoW-Methode
• Impact/Effort Matrix
• Kano Model
• Tree Testing
• User Flow Mapping
• Task Flows
• Journey Mapping
• Content Mapping
• Storyboard and Scenarios

**Tip**
Upload results or documents here to be able to access insights at a later stage.

Do you want me to go into specific methods? No problem! I am happy to help you use methods purposefully and implement them.`,
    learnMoreActions: FEATURE_METHODS,
    actions: ['Create designs', 'Complete Design'],
  })
}

async function addCreateDesignsEntry(addEntry: ReturnType<typeof usePhase>['addEntry']) {
  await addEntry({
    role: 'assistant',
    heading: '🖌️ Create designs',
    content: `Let's go! 🏁

Your product is now defined. You know your user groups, you are aware of the biggest pain points, and you know how you want to solve them. You have defined features and have already outlined rough user flows. Now start with the design.

Typically, this phase is divided into 2-3 stages:
• Scribbles: rough sketches to visualize your idea
• Wireframes: rough sketches to visually structure functions and content
• Mock ups: detailed elaborated design previews of the finished product

Do you want me to go into specific methods? No problem! I am happy to help you use methods purposefully and implement them.`,
    learnMoreActions: DESIGN_STAGE_METHODS,
    actions: ['Generate design', 'Get design proposals', 'Get inspiration list', 'Complete Design'],
  })
}

export default function DesignPage() {
  const { project, entries, loading, addEntry, replaceEntries, completePhase, projectId } = usePhase('design')
  const initialized = useRef(false)
  const completionPosted = useRef(false)
  const [thinking, setThinking] = useState(false)

  const projectContext = useMemo(() => [
    project?.name ? `Project: ${project.name}` : '',
    project?.researchResults?.research ? `Research findings: ${project.researchResults.research.slice(0, 400)}` : '',
    project?.researchResults?.competitors ? `Competitor analysis: ${project.researchResults.competitors.slice(0, 400)}` : '',
    ...entries.slice(-8).map(entry => `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.heading ? `${entry.heading}\n` : ''}${entry.content}`),
  ].filter(Boolean).join('\n\n'), [entries, project])

  async function askAI(userText: string) {
    setThinking(true)
    try {
      const history: APIChatMessage[] = entries.slice(-12).map(entry => ({
        role: entry.role as 'user' | 'assistant',
        content: entry.heading ? `${entry.heading}\n${entry.content}` : entry.content,
      }))
      history.push({ role: 'user', content: userText })
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, phase: 'design', phaseLabel: 'Design', projectContext }),
      })
      if (!res.ok) {
        const msg = await readApiError(res)
        await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: DEFAULT_ACTIONS })
        return
      }
      const data: ChatResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        actions: data.actions?.length ? data.actions : DEFAULT_ACTIONS,
        isOutcome: true,
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the AI service.\n\nTechnical detail: ${msg}\n\nCheck your API key in \`.env.local\`.`, actions: DEFAULT_ACTIONS })
    } finally {
      setThinking(false)
    }
  }

  useEffect(() => {
    if (loading || !projectId) return

    if (initialized.current) return
    initialized.current = true

    const isStale = entries.length > 0 && entries.every(entry => entry.createdAt < CONTENT_VERSION_DATE)
    const needsInit = isStale || entries.length === 0
    if (!needsInit) return

    replaceEntries([
      {
        role: 'assistant',
        heading: '🎨 Design',
        isAdapted: true,
        content: `Let's go! 🏁

**Design product**
Great, you have decided on a solution. Now it gets exciting. Now you are planning out your idea. It is meant to help you concretize your idea or solution and make it visual for you, your team, and your users.
Start with a rough draft of your solution.

**Recommended methods**
• Concept sheets
• Value proposition canvas
• Storytelling
• Personas

How would you like to proceed?`,
        learnMoreActions: IDEA_METHODS,
        actions: ['Describe idea', 'Define features', 'Complete Design'],
      },
    ]).catch(console.error)
  }, [entries, loading, project, projectId, replaceEntries])

  async function handleAction(action: string, files: File[] = []) {
    void files

    if (action.startsWith('__conceptSubmit__:')) {
      try {
        const answers = JSON.parse(action.replace('__conceptSubmit__:', '')) as ConceptSheetAnswers
        await addEntry({ role: 'user', content: 'Submitted concept sheet questionnaire' })
        await addEntry({
          role: 'assistant',
          heading: '📄 Your Concept Sheet',
          content: `Based on your information, I have created a concept sheet for you:

**Tip**
Plan concrete next steps to, for example, address assumptions and risks. Distribute the collected tasks within your team and try to find answers together and discuss risks.

The results created do not match your requirements? No problem! I am happy to help you better tailor the results to your wishes. Use the input field for this.

How would you like to proceed?`,
          researchContent: buildConceptSheetHtml(answers),
          researchLabel: 'ConceptSheet.pdf',
          isOutcome: true,
          actions: ['Define features', 'Create designs', 'Complete Design'],
        })
      } catch {
        await addEntry({ role: 'assistant', heading: '⚠️ Invalid questionnaire data', content: 'The concept sheet answers could not be processed. Please try again.', actions: ['Describe idea', 'Define features', 'Complete Design'] })
      }
      return
    }

    if (action.startsWith('__designSubmit__:')) {
      let answers: DesignQuestionnaireAnswers
      try {
        answers = JSON.parse(action.replace('__designSubmit__:', '')) as DesignQuestionnaireAnswers
      } catch {
        await addEntry({ role: 'assistant', heading: '⚠️ Error', content: 'Could not read questionnaire answers. Please try again.', actions: ['Generate concrete design', 'Get design proposals', 'Get inspiration list', 'Complete Design'] })
        return
      }
      await addEntry({ role: 'user', content: 'Submitted design questionnaire' })
      setThinking(true)
      try {
        const res = await fetch('/api/generate-design', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers, projectContext }),
        })
        if (!res.ok) {
          const msg = await readApiError(res)
          await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Generate concrete design', 'Get design proposals', 'Complete Design'] })
          return
        }
        const data = await res.json() as GenerateDesignResponse
        await addEntry({
          role: 'assistant',
          heading: data.heading,
          content: data.content,
          researchContent: data.htmlContent,
          researchLabel: `DesignSpec-${(answers.whatToDesign || 'design').replace(/\s+/g, '-').slice(0, 30)}.pdf`,
          isDesignSpec: true,
          isOutcome: true,
          actions: ['Get design proposals', 'Get inspiration list', 'Complete Design'],
        })
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not generate design spec.\n\nTechnical detail: ${msg}`, actions: ['Generate concrete design', 'Complete Design'] })
      } finally {
        setThinking(false)
      }
      return
    }

    await addEntry({ role: 'user', content: action })

    if (action === 'Describe idea') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Describe idea',
        content: `Let's go! 🏁

Great! You have decided on an idea. To better assist you in the upcoming phases, I need a few pieces of information about your product idea. Additionally, a summary of your idea helps you identify and address major inconsistencies or still unresolved uncertainties.

To capture your idea, I use the concept sheet. Please answer all questions so that I can fully capture your idea and create a concept sheet for you from it.`,
        actions: ['Start questionnaire', 'Skip'],
      })
      return
    }

    if (action === 'Start questionnaire') {
      await addEntry({ role: 'assistant', content: '', showConceptQuestionnaire: true })
      return
    }

    if (action === 'Skip' || action === 'Define features') {
      await addDefineFeaturesEntry(addEntry)
      return
    }

    if (action === 'Create designs') {
      await addCreateDesignsEntry(addEntry)
      return
    }

    if (METHOD_DETAILS[action]) {
      const method = METHOD_DETAILS[action]
      const context = getMethodContext(action)
      await addEntry({
        role: 'assistant',
        heading: method.heading,
        content: method.content,
        learnMoreActions: context.learnMoreActions,
        actions: context.actions,
        isOutcome: true,
      })
      return
    }

    if (action === 'Generate design') {
      await addEntry({
        role: 'assistant',
        heading: '🎨 Generate design',
        content: `Do you need help developing your idea? No problem! Choose how you'd like to proceed:

**Generate concrete design** — answer a short questionnaire so I can create a tailored design specification for a specific area of your product, downloadable as PNG.

**Get design proposals** — I'll generate design ideas based on everything I already know about your product. No extra input needed.

**Get inspiration list** — I'll collect relevant design inspiration links based on your product concept.`,
        actions: ['Generate concrete design', 'Get design proposals', 'Get inspiration list'],
      })
      return
    }

    if (action === 'Generate concrete design') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Generate concrete design',
        content: '',
        showDesignQuestionnaire: true,
      })
      return
    }

    if (action === 'Get design proposals') {
      setThinking(true)
      try {
        const history: APIChatMessage[] = [
          ...entries.slice(-8).map(e => ({ role: e.role as 'user' | 'assistant', content: e.heading ? `${e.heading}\n${e.content}` : e.content })),
          { role: 'user' as const, content: 'Based on all the project information and research collected so far, generate 3–5 concrete design proposals for key screens or areas of this product. For each proposal describe: what screen/area it covers, the key UI elements, layout structure, and interaction pattern. Be specific and actionable.' },
        ]
        const [textRes, imagesRes] = await Promise.all([
          fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: history, phase: 'design', phaseLabel: 'Design', projectContext }),
          }),
          fetch('/api/generate-design-images', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ proposalsText: projectContext, projectContext }),
          }),
        ])

        if (!textRes.ok) {
          const msg = await readApiError(textRes)
          await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Generate concrete design', 'Get inspiration list', 'Complete Design'] })
          return
        }
        const textData = await textRes.json() as ChatResponse
        const imagesData = imagesRes.ok ? await imagesRes.json() as { images: Array<{ label: string; url: string }> } : { images: [] }

        await addEntry({
          role: 'assistant',
          heading: textData.heading || '🖼️ Design proposals',
          content: textData.content,
          designImages: imagesData.images.length > 0 ? imagesData.images : undefined,
          isOutcome: true,
          actions: ['Generate concrete design', 'Get inspiration list', 'Complete Design'],
        })
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not generate design proposals.\n\nTechnical detail: ${msg}`, actions: ['Generate concrete design', 'Complete Design'] })
      } finally {
        setThinking(false)
      }
      return
    }

    if (action === 'Generate inspiration list' || action === 'Get inspiration list') {
      setThinking(true)
      try {
        const res = await fetch('/api/design-inspiration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectContext }),
        })
        if (!res.ok) {
          const msg = await readApiError(res)
          await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Generate concrete design', 'Get design proposals', 'Complete Design'] })
          return
        }
        const data = await res.json() as { heading: string; intro: string; sources: Array<{ name: string; url: string; description: string }>; disclaimer: string }
        await addEntry({
          role: 'assistant',
          heading: data.heading || '🔗 Design inspiration',
          content: data.intro || 'Here are some design inspiration sources relevant to your product:',
          competitorLinks: data.sources,
          competitorLinksIntro: data.intro,
          competitorLinksDisclaimer: data.disclaimer,
          isOutcome: true,
          actions: ['Generate concrete design', 'Get design proposals', 'Complete Design'],
        })
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not generate inspiration list.\n\nTechnical detail: ${msg}`, actions: ['Generate concrete design', 'Complete Design'] })
      } finally {
        setThinking(false)
      }
      return
    }

    if (action === 'Complete Design') {
      if (completionPosted.current) return
      completionPosted.current = true

      const allArtifacts = entries.filter(e => e.researchContent && e.researchLabel)
      const conceptSheet = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('concept')).slice(-1)[0]
      const designSpec = allArtifacts.filter(e => e.isDesignSpec || e.researchLabel?.toLowerCase().includes('design spec')).slice(-1)[0]

      // Design images entries
      const imageEntries = entries.filter(e => e.designImages && e.designImages.length > 0)
      const latestImages = imageEntries[imageEntries.length - 1]

      // Design proposal
      const proposalEntries = entries.filter(e => e.heading?.toLowerCase().includes('proposal') && e.content.length > 50)
      const latestProposal = proposalEntries[proposalEntries.length - 1]

      // Inspiration links
      const inspirationEntry = entries.filter(e => e.competitorLinks && e.heading?.toLowerCase().includes('inspir')).slice(-1)[0]

      // Methods used
      const DESIGN_METHODS: Record<string, string> = {
        'Scribbles': 'Low-fidelity paper sketches to explore layout concepts',
        'Wireframes': 'Structural blueprints showing layout without visual design',
        'Mock-ups': 'High-fidelity static visual representations of the design',
        'Prototyping': 'Interactive model of the product for user testing',
        'Mood Board': 'Visual collage to define the aesthetic direction',
        'Style Guide': 'Documented visual standards: colors, typography, components',
      }
      const usedMethods = entries
        .filter(e => e.isOutcome && e.heading && Object.keys(DESIGN_METHODS).some(m => e.heading!.includes(m)))
        .map(e => Object.keys(DESIGN_METHODS).find(m => e.heading!.includes(m))!)
        .filter((v, i, arr) => arr.indexOf(v) === i)

      const nextPhaseIdx = project?.phases.findIndex(p => p.id === 'design') ?? -1
      const nextPhase = project?.phases.slice(nextPhaseIdx + 1).find(p => p.status !== 'done')
      const nextLabel = nextPhase?.label ?? 'Testing'
      const nextId = nextPhase?.id ?? 'testing'

      const artifacts = [conceptSheet, designSpec].filter((x): x is NonNullable<typeof x> => !!x)

      const summaryLines: string[] = [
        `Great work! You have completed the Design phase and created tangible design outputs.`,
        ``,
      ]
      if (artifacts.length > 0) {
        summaryLines.push(`**📎 Created in this phase**`)
        artifacts.forEach(e => summaryLines.push(`• 📄 ${e.researchLabel ?? e.heading}`))
        summaryLines.push(``)
      }
      if (latestImages?.designImages?.length) {
        summaryLines.push(`**🖼️ Generated design images (${latestImages.designImages.length})**`)
        latestImages.designImages.forEach(img => summaryLines.push(`• ${img.label}`))
        summaryLines.push(``)
      }
      if (latestProposal) {
        summaryLines.push(`**📝 Latest design proposal**`)
        const preview = latestProposal.content.split('\n').filter(Boolean).slice(0, 2).join(' ').slice(0, 130)
        summaryLines.push(`${preview}…`)
        summaryLines.push(``)
      }
      if (inspirationEntry?.competitorLinks?.length) {
        summaryLines.push(`**🔗 Inspiration links (${inspirationEntry.competitorLinks.length})**`)
        inspirationEntry.competitorLinks.slice(0, 3).forEach(c => summaryLines.push(`• ${c.name}`))
        summaryLines.push(``)
      }
      if (usedMethods.length > 0) {
        summaryLines.push(`**🎨 Methods used**`)
        usedMethods.forEach(m => summaryLines.push(`• **${m}** — ${DESIGN_METHODS[m]}`))
        summaryLines.push(``)
      }
      summaryLines.push(`Ready to move on? Let's start testing.`)

      const summaryArtifacts = artifacts.filter(e => e.researchContent).map(e => ({
        heading: e.heading ?? e.researchLabel ?? 'File',
        researchContent: e.researchContent!,
        researchLabel: e.researchLabel ?? 'file.pdf',
      }))

      await addEntry({
        role: 'assistant',
        heading: '✅ Design — complete',
        content: summaryLines.join('\n'),
        isOutcome: true,
        summarySectionArtifacts: summaryArtifacts.length > 0 ? summaryArtifacts : undefined,
        actions: [`Start ${nextLabel} Phase`],
      })

      void completePhase(nextId)
      return
    }

    if (/^Start .+ Phase$/.test(action)) {
      const label = action.replace(/^Start /, '').replace(/ Phase$/, '')
      const targetPhase = project?.phases.find(p => p.label.toLowerCase() === label.toLowerCase())
      if (targetPhase) {
        window.location.href = `/${projectId}/${targetPhase.id}`
      }
      return
    }

    await askAI(action)
  }

  const ThinkingDots = () => (
    <div className="flex items-center gap-2 mb-6">
      <div className="flex gap-1">
        {[0, 1, 2].map(index => (
          <span key={index} className="w-2 h-2 rounded-full" style={{ background: 'var(--color-accent)', opacity: 0.5, animation: `pulse 1.2s ease-in-out ${index * 0.2}s infinite` }} />
        ))}
      </div>
      <span className="text-xs" style={{ color: '#5a5f78' }}>UXORA is thinking…</span>
    </div>
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
        Loading…
      </div>
    )
  }

  return (
    <PhaseLayout
      phaseId="design"
      phaseLabel="Design"
      projectName={project?.name}
      onSend={(text, nextFiles) => handleAction(text, nextFiles)}
      inputDisabled={thinking}
    >
      {entries.map(entry => (
        <ChatMessage key={entry.id} entry={entry} onAction={handleAction} />
      ))}
      {thinking && <ThinkingDots />}
    </PhaseLayout>
  )
}
