import React, { useEffect, useMemo, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'
import { readApiError } from '../../lib/apiError'
import { stripMarkdown } from '../../lib/stripMarkdown'
import type { UsabilityBlocks } from '../../types/project'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'

// ─── HTML builder ────────────────────────────────────────────────────────────

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function buildSection(title: string, body: string) {
  return `<h2>${esc(title)}</h2>${body}`
}

function lines(n: number) {
  return Array.from({ length: n }, () => '<div class="note-line"></div>').join('')
}

export function buildUsabilityQuestionnaireHtml(blocks: UsabilityBlocks, projectName: string): string {
  const dateLabel = new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
  const sections: string[] = []

  if (blocks.preTesting) {
    sections.push(buildSection('Pre-Test Questions', `
      <div class="question">1. What is your role / occupation?</div>
      <div class="question">2. How often do you use products similar to <em>${esc(projectName)}</em>?
        <div class="scale">
          <span>Never</span><span>Rarely</span><span>Sometimes</span><span>Often</span><span>Daily</span>
        </div>
      </div>
      <div class="question">3. On a scale of 1–5, how comfortable are you with technology in general? (1 = not at all, 5 = very comfortable)</div>
    `))
  }

  if (blocks.thinkAloud) {
    sections.push(buildSection('Think-Aloud Instruction', `
      <p>Please think aloud as you work through the tasks. There are no right or wrong answers — we are testing the product, not you. Your honest reactions and comments are the most valuable thing you can share.</p>
    `))
  }

  if (blocks.taskScenarios) {
    sections.push(buildSection('Task Scenarios', `
      <p><em>Complete the following tasks. Think aloud as you work.</em></p>
      <div class="question"><strong>Task 1:</strong> [Describe the first core task here]<br/>Start with: [Starting point / screen]</div>
      <div class="question"><strong>Task 2:</strong> [Describe the second task here]<br/>Start with: [Starting point / screen]</div>
      <div class="question"><strong>Task 3:</strong> [Describe the third task here]<br/>Start with: [Starting point / screen]</div>
    `))
  }

  if (blocks.postTaskRating) {
    sections.push(buildSection('Post-Task Rating (Single Ease Question)', `
      <p>After each task, rate: <em>"Overall, how would you rate the difficulty of this task?"</em></p>
      <div class="scale">
        <span>1<br/>Very Difficult</span>
        <span>2</span><span>3</span><span>4</span><span>5</span><span>6</span>
        <span>7<br/>Very Easy</span>
      </div>
      <div class="question">Task 1 rating: _____ &nbsp;&nbsp; Task 2 rating: _____ &nbsp;&nbsp; Task 3 rating: _____</div>
    `))
  }

  if (blocks.sus) {
    const susItems = [
      'I think that I would like to use this system frequently.',
      'I found the system unnecessarily complex.',
      'I thought the system was easy to use.',
      'I think that I would need the support of a technical person to be able to use this system.',
      'I found the various functions in this system were well integrated.',
      'I thought there was too much inconsistency in this system.',
      'I would imagine that most people would learn to use this system very quickly.',
      'I found the system very cumbersome to use.',
      'I felt very confident using the system.',
      'I needed to learn a lot of things before I could get going with this system.',
    ]
    const scale = '<div class="scale"><span>1<br/>Strongly Disagree</span><span>2</span><span>3</span><span>4</span><span>5<br/>Strongly Agree</span></div>'
    sections.push(buildSection('System Usability Scale (SUS)', `
      <p><em>For each statement, circle a number from 1 (Strongly Disagree) to 5 (Strongly Agree).</em></p>
      ${susItems.map((item, i) => `<div class="question">${i + 1}. ${esc(item)}${scale}</div>`).join('')}
    `))
  }

  if (blocks.nps) {
    sections.push(buildSection('Net Promoter Score (NPS)', `
      <div class="question">How likely are you to recommend <em>${esc(projectName)}</em> to a friend or colleague?</div>
      <div class="scale">
        <span>0<br/>Not at all likely</span>
        <span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
        <span>6</span><span>7</span><span>8</span><span>9</span>
        <span>10<br/>Extremely likely</span>
      </div>
    `))
  }

  if (blocks.openFeedback) {
    sections.push(buildSection('Open Feedback', `
      <div class="question">1. What did you like most about the product?</div>
      ${lines(3)}
      <div class="question">2. What was most confusing or frustrating?</div>
      ${lines(3)}
      <div class="question">3. What would you change or improve?</div>
      ${lines(3)}
    `))
  }

  if (blocks.observationNotes) {
    sections.push(buildSection('Moderator Observation Notes', `
      <p><em>Use this section to note participant behaviour, hesitations, errors, and verbal comments during the session.</em></p>
      ${lines(12)}
    `))
  }

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #1a1a2e; font-size: 13px; line-height: 1.6; }
  h1 { font-size: 22px; border-bottom: 2px solid #34d399; padding-bottom: 8px; margin-bottom: 4px; }
  h2 { font-size: 15px; margin-top: 28px; margin-bottom: 8px; color: #1a1a2e; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
  p { margin: 6px 0; }
  .question { margin: 10px 0; padding-left: 8px; }
  .scale { display: flex; gap: 16px; margin: 6px 0 6px 8px; font-size: 11px; color: #555; }
  .note-line { border-bottom: 1px solid #d1d5db; height: 28px; margin: 4px 0; }
  em { color: #4b5563; }
  footer { margin-top: 40px; font-size: 11px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 8px; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
  <h1>Usability Test Questionnaire</h1>
  <p style="color:#6b7280;font-size:12px;">Project: ${esc(projectName)} &nbsp;·&nbsp; Generated by UXORA &nbsp;·&nbsp; ${esc(dateLabel)}</p>
  ${sections.join('\n')}
  <footer>Generated by UXORA — AI-powered design thinking coach.</footer>
</body>
</html>`
}

// ─── PDF helper ──────────────────────────────────────────────────────────────

function iframePrint(html: string) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:800px;height:1px;border:none;'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument ?? iframe.contentWindow?.document
  if (!doc) { document.body.removeChild(iframe); return }
  doc.open(); doc.write(html); doc.close()
  setTimeout(() => {
    iframe.contentWindow?.print()
    setTimeout(() => { try { document.body.removeChild(iframe) } catch {} }, 2000)
  }, 400)
}

void iframePrint

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_TESTING_ACTIONS = ['Create Prototype', 'Prepare Usability Testing', 'Complete Testing']

// ─── Page component ──────────────────────────────────────────────────────────

export default function TestingPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('testing')
  const [view, setView] = useState<'chat' | 'summary'>('chat')
  const [thinking, setThinking] = useState(false)
  const [pendingQuestionnaireGoal, setPendingQuestionnaireGoal] = useState(false)

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: '🧪 Testing',
        isAdapted: true,
        content: `Testing is used to put your prototype to the test and gather feedback from potential users. It's about identifying usability issues, getting feedback on your ideas, and iterating on your design.

Testing typically takes about 3–4 weeks, but very much depends on your approach and the number of test participants.

💡 Tip: Always test with real users! Even if they are not your target group, they will give you valuable feedback.

How would you like to start?`,
        actions: ['Create Prototype', 'Prepare Usability Testing', 'Complete Testing'],
      })
    }
  }, [loading, entries.length])

  const summaryInsights = useMemo(() =>
    entries
      .filter(e => e.isOutcome && !e.researchContent)
      .map(e => ({
        heading: e.heading ?? 'Finding',
        excerpt: (() => {
          const plain = stripMarkdown(e.content)
          return plain.length > 120 ? plain.slice(0, 120).trimEnd() + '…' : plain
        })(),
      }))
  , [entries])

  const projectContext = useMemo(() => [
    project?.name ? `Project: ${project.name}` : '',
    project?.researchResults?.research ? `Research: ${project.researchResults.research.slice(0, 400)}` : '',
    ...entries.slice(-8).map(e => `${e.role === 'user' ? 'User' : 'Assistant'}: ${e.heading ? `${e.heading}\n` : ''}${e.content}`),
  ].filter(Boolean).join('\n\n'), [entries, project])

  async function askAI(userText: string) {
    setThinking(true)
    try {
      const history: APIChatMessage[] = entries.slice(-12).map(e => ({
        role: e.role as 'user' | 'assistant',
        content: e.heading ? `${e.heading}\n${e.content}` : e.content,
      }))
      history.push({ role: 'user', content: userText })
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history, phase: 'testing', phaseLabel: 'Testing', projectContext }),
      })
      if (!res.ok) {
        const msg = await readApiError(res)
        await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: DEFAULT_TESTING_ACTIONS })
        return
      }
      const data: ChatResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        actions: data.actions?.length ? data.actions : DEFAULT_TESTING_ACTIONS,
        isOutcome: true,
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the AI service.\n\nTechnical detail: ${msg}`, actions: DEFAULT_TESTING_ACTIONS })
    } finally {
      setThinking(false)
    }
  }

  async function handleAction(action: string) {
    if (action === '__repeat__' || action === 'Repeat') {
      setView('chat')
      return
    }

    // pendingQuestionnaireGoal: treat next action as the goal text
    if (pendingQuestionnaireGoal) {
      setPendingQuestionnaireGoal(false)
      await addEntry({ role: 'user', content: action })
      await addEntry({
        role: 'assistant',
        heading: '📝 Build your questionnaire',
        content: `Based on your goal: "${action}", select which building blocks to include:`,
        showUsabilityQuestionnaire: true,
        actions: [],
      })
      return
    }

    // Usability questionnaire submission
    if (action.startsWith('__usabilitySubmit__:')) {
      try {
        const blocks = JSON.parse(action.replace('__usabilitySubmit__:', '')) as UsabilityBlocks
        await addEntry({ role: 'user', content: 'Generated usability test questionnaire' })
        await addEntry({
          role: 'assistant',
          heading: '📋 Usability Test Questionnaire',
          content: `Your questionnaire is ready!

**Tips for using your questionnaire**
• Print one copy per participant
• Pilot test with one person before the main sessions
• Don't read the questions aloud — let participants read independently
• The SUS score is calculated: (sum of odd items − 5) + (25 − sum of even items) × 2.5

The questionnaire doesn't fit? Use the input field to describe changes, or generate a new one.`,
          researchContent: buildUsabilityQuestionnaireHtml(blocks, project?.name ?? 'Untitled Project'),
          researchLabel: 'Usability_Questionnaire.pdf',
          isOutcome: true,
          actions: ['Moderate Usability Testing', 'Analyze Usability Testing', 'Generate questionnaire'],
        })
      } catch {
        await addEntry({ role: 'assistant', heading: '⚠️ Error', content: 'Could not generate the questionnaire. Please try again.', actions: DEFAULT_TESTING_ACTIONS })
      }
      return
    }

    await addEntry({ role: 'user', content: action })

    if (action === 'Create Prototype') {
      await addEntry({
        role: 'assistant',
        heading: '🖼️ Create Prototype',
        isOutcome: true,
        content: `A prototype is a simplified version of your future product. It helps you quickly test your idea with real users before investing too much time in development.

**Fidelity levels**
• **Low-fidelity (Lo-Fi):** Simple sketches or paper prototypes. Quick and cheap. Good for testing basic concepts.
• **Mid-fidelity:** Wireframes with basic interactions. Good for testing navigation and task flows.
• **High-fidelity (Hi-Fi):** Looks close to the final product. Good for detailed usability testing.

**Recommended Tools**
• **Balsamiq** — Lo-fi wireframes, fast and easy
• **Marvel** — Fast prototyping from sketches or images
• **Proto.io** — Interactive prototypes without coding
• **Figma** — Industry standard. Wireframes, mockups, and prototypes
• **Adobe XD** — Design and prototyping tool
• **Sketch** — Mac-only design and prototyping

Do you need help selecting a tool or getting started? I am happy to help!`,
        actions: ['Prepare Usability Testing', 'Complete Testing'],
      })
      return
    }

    if (action === 'Prepare Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Prepare Usability Testing',
        isOutcome: true,
        content: `Proper preparation makes usability testing more effective and helps you get meaningful results.

**6 steps to prepare your test**

1. **Define your research goals** — What do you want to find out? What questions should be answered?
2. **Create test tasks** — What tasks should participants complete? Make them realistic and specific.
3. **Select your test object** — What will you test? A prototype, a live product, a competitor product?
4. **Recruit participants** — Aim for 5–8 participants per round of testing. More is not always better.
5. **Choose your testing environment** — Remote, in-person, or moderated? Each has trade-offs.
6. **Select your methods** — Which testing methods best fit your goals?

**Testing methods you can use:**`,
        actions: ['Think-aloud', 'Task-Success-Rate', 'System Usability Scale', 'Remote Usability Testing', 'A/B Testing', 'Choose standardized questionnaire', 'Generate questionnaire', 'Moderate Usability Testing', 'Analyze Usability Testing', 'Complete Testing'],
      })
      return
    }

    if (action === 'Think-aloud') {
      await addEntry({
        role: 'assistant',
        heading: '💬 Think-aloud Protocol',
        isOutcome: true,
        content: `In think-aloud testing, participants verbalize their thoughts while using your product. This gives you a real-time window into their mental model.

**How to run it:**
• Ask participants to say what they see, think, and do while completing tasks
• As the moderator, stay quiet — only intervene if they get completely stuck
• Record sessions for later analysis

**When to use it:** Best for discovering why users struggle, not just where.

**Tip:** Practice think-aloud with a short warm-up task before the main test.`,
        actions: ['Task-Success-Rate', 'Generate questionnaire', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'Task-Success-Rate') {
      await addEntry({
        role: 'assistant',
        heading: '✅ Task Success Rate',
        isOutcome: true,
        content: `Task success rate measures how many participants successfully complete a given task.

**How to calculate:**
Success Rate = (Tasks completed / Total task attempts) × 100

**How to run it:**
• Define clear tasks with measurable success criteria
• Record whether each participant completed the task (binary: success / fail)
• Also measure time-on-task for efficiency insights

**Benchmark:** 70–80% success rate is a common target for usable products.`,
        actions: ['Think-aloud', 'Generate questionnaire', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'System Usability Scale') {
      await addEntry({
        role: 'assistant',
        heading: '📊 System Usability Scale (SUS)',
        isOutcome: true,
        content: `SUS is a 10-question standardized questionnaire measuring perceived usability.

**Scoring:**
• Responses are on a 5-point Likert scale
• A score above 68 is considered above average
• 80+ is excellent

**When to use it:** After a usability test session. Takes less than 5 minutes to complete.

Use the "Generate questionnaire" option to create an individual questionnaire with SUS integrated.`,
        actions: ['Generate questionnaire', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'Remote Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '🌐 Remote Usability Testing',
        isOutcome: true,
        content: `Test with participants anywhere in the world, without needing a lab or physical presence.

**Types:**
• **Moderated remote:** You facilitate via video call (Zoom, Teams, Google Meet)
• **Unmoderated remote:** Participants complete tasks independently with a tool

**Tools for unmoderated testing:**
• Maze — task flows and usability testing
• Lookback — session recording
• UserTesting — participant panel + recording

**Advantages:** Large geographic reach, lower cost, flexible scheduling`,
        actions: ['Generate questionnaire', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'A/B Testing') {
      await addEntry({
        role: 'assistant',
        heading: '🆎 A/B Testing',
        isOutcome: true,
        content: `A/B testing compares two versions of a design to see which performs better on a specific metric.

**How to run it:**
• Show version A to one group, version B to another
• Measure a specific metric (conversion rate, task completion, clicks)
• Ensure groups are large enough for statistical significance

**When to use it:** Best for comparing specific design decisions with measurable outcomes.

**Tip:** Only change one variable at a time — otherwise you won't know what caused the difference.`,
        actions: ['Generate questionnaire', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'Choose standardized questionnaire' || action === 'Select Standardized Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Standardized Questionnaires',
        isOutcome: true,
        content: `Standardized questionnaires help you measure usability in a reliable and comparable way.

**SUS — System Usability Scale** (10 questions)
The most widely used questionnaire. Quick and reliable. Score of 68+ = above average.

**UMUX-Lite** (2 questions)
Ultra-short usability measure. Correlates well with SUS. Good for longitudinal studies.

**UEQ — User Experience Questionnaire** (26 questions, either-or format)
Measures classic usability plus hedonic quality (stimulation, attractiveness).

**QUIS — Questionnaire for User Interface Satisfaction** (27 questions)
Comprehensive. Covers screen design, terminology, feedback, and learning.

**AttrakDiff** 
Measures pragmatic and hedonic qualities. Good for emotional aspects of UX.

**SUPR-Q — Standardized User Experience Percentile Rank Questionnaire**
Designed for websites. Covers usability, trust, loyalty, and appearance.

**NASA-TLX — Task Load Index** (6 questions)
Measures workload, not usability. Good for task-heavy interfaces.

**SEQ — Single Ease Question** (1 question, 7-point scale)
"How difficult was this task?" — super lightweight, post-task measure.

**NPS — Net Promoter Score** (1 question)
"How likely are you to recommend this?" — measures loyalty, not usability per se.

Use the "Generate questionnaire" option to create an individual questionnaire with any of these integrated.`,
        actions: ['Generate questionnaire', 'Moderate Usability Testing', 'Analyze Usability Testing'],
      })
      return
    }

    if (action === 'Generate questionnaire' || action === 'Generate Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: '📝 Generate Questionnaire',
        content: 'What do you want to find out in your interview or testing? Please describe your goals so I can suggest the best questionnaire building blocks.',
        actions: [],
      })
      setPendingQuestionnaireGoal(true)
      return
    }

    if (action === 'Moderate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '🎤 Moderate Usability Testing',
        isOutcome: true,
        content: `A good moderation ensures high-quality results. Here are 7 steps to prepare yourself:

1. **Prepare yourself** — Know the tasks and the prototype well before the test
2. **Prepare the environment** — Set up the testing space (equipment, recording tools, prototype access)
3. **Welcome the participant** — Explain the goal: you are testing the product, not the person
4. **Explain think-aloud** — Ask participants to verbalize their thoughts during the test
5. **Complete a warm-up task** — Start with a simple task to make participants comfortable
6. **Conduct the test** — Observe, take notes, don't lead or help (unless they're completely stuck)
7. **Close the session** — Thank the participant, ask for final thoughts, collect any questionnaires

💡 Don't take negative results personally. Every problem you discover is a chance to improve your product!`,
        actions: ['Analyze Usability Testing', 'Complete Testing'],
      })
      return
    }

    if (action === 'Analyze Usability Testing' || action === 'Evaluate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '🔍 Analyze Usability Testing',
        isOutcome: true,
        content: `Analyzing test results helps you turn raw observations into actionable insights.

**7 steps for analysis**

1. **Collect all observations** — Gather notes, recordings, and questionnaire data from all sessions
2. **Cluster findings** — Group similar observations using affinity mapping. Look for patterns.
3. **Evaluate and prioritize** — Which issues occurred most often? Which had the biggest impact?
4. **Derive insights** — What do the patterns tell you about user needs or pain points?
5. **Answer your research questions** — Go back to your original goals. What did you learn?
6. **Define action items** — Turn insights into concrete design changes or further research needs
7. **Communicate findings** — Share results with your team through a report or presentation

💡 Tip: Use affinity mapping (sticky notes, Miro) to cluster observations visually.`,
        actions: ['Complete Testing'],
      })
      return
    }

    if (action === 'Complete Testing' || action === 'Complete Phase' || action === 'Complete Development Process') {
      setView('summary')
      completePhase().catch(console.error)
      return
    }

    // Freetext → AI
    await askAI(action)
  }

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

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
      Loading…
    </div>
  )

  if (view === 'summary') {
    return (
      <PhaseLayout
        phaseId="testing"
        phaseLabel="Testing"
        projectName={project?.name}
        onSend={(text) => handleAction(text)}
        scrollToTop
      >
        <div className="rounded-2xl p-7 mb-8" style={{ background: 'var(--color-surface)', border: '1.5px solid rgba(52,211,153,0.35)' }}>
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5" style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}>
            ✅
          </div>
          <h2 className="text-xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
            🧪 Testing — complete
          </h2>
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#a0a6bc' }}>
            Super! You have successfully developed your idea user-centered through all phases. You have not only gathered important insights, but implemented them thoughtfully in your design.
          </p>

          {summaryInsights.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-3" style={{ color: '#e8eaf0' }}>💡 Key findings from this phase</h3>
              <div className="flex flex-col gap-2">
                {summaryInsights.map((insight, i) => (
                  <div key={i} className="rounded-xl px-4 py-3" style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)' }}>
                    <p className="text-sm font-semibold mb-1" style={{ color: '#e8eaf0' }}>{insight.heading}</p>
                    <p className="text-xs leading-relaxed" style={{ color: '#8b91a8' }}>{insight.excerpt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {entries.filter(e => e.researchContent && e.heading?.toLowerCase().includes('questionnaire')).length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-bold mb-3" style={{ color: '#e8eaf0' }}>📋 Created Questionnaires</h3>
              <div className="flex flex-col gap-2">
                {entries
                  .filter(e => e.researchContent && e.heading?.toLowerCase().includes('questionnaire'))
                  .map((e, i) => (
                    <div key={i} className="rounded-xl px-4 py-3 flex items-center justify-between" style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)' }}>
                      <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>{e.heading ?? 'Questionnaire'}</p>
                      <button
                        onClick={() => {
                          if (e.researchContent) {
                            const blob = new Blob([e.researchContent], { type: 'text/html' })
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a')
                            a.href = url
                            a.download = 'QuestionnaireUsabilityTesting.html'
                            a.click()
                            URL.revokeObjectURL(url)
                          }
                        }}
                        className="flex items-center gap-1 text-xs px-3 py-1 rounded-lg"
                        style={{ background: 'rgba(108,99,255,0.15)', color: '#6c63ff', border: '1px solid rgba(108,99,255,0.3)' }}
                      >
                        ⬇ Download
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <p className="text-sm text-center" style={{ color: '#a0a6bc' }}>Are you ready to complete the full process?</p>
            <button
              onClick={() => completePhase('complete')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-accent)', color: '#fff' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
            >
              Complete the process →
            </button>
            <button
              onClick={() => setView('chat')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-surface-2)', color: '#e8eaf0', border: '1.5px solid var(--color-border)' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
            >
              Repeat
            </button>
          </div>
        </div>

        <p className="text-xs font-medium mb-6" style={{ color: '#5a5f78' }}>↓ Conversation history</p>
        {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
      </PhaseLayout>
    )
  }

  return (
    <PhaseLayout
      phaseId="testing"
      phaseLabel="Testing"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
      inputDisabled={thinking}
    >
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
      {thinking && <ThinkingDots />}
    </PhaseLayout>
  )
}
