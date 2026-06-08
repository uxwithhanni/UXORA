import React, { useEffect, useMemo, useRef, useState } from 'react'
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

  if (blocks.umuxLite) {
    const scale2 = '<div class="scale"><span>1<br/>Strongly Disagree</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7<br/>Strongly Agree</span></div>'
    sections.push(buildSection('UMUX-Lite', `
      <p><em>Rate each statement from 1 (Strongly Disagree) to 7 (Strongly Agree).</em></p>
      <div class="question">1. ${esc(projectName)}'s capabilities meet my requirements.${scale2}</div>
      <div class="question">2. ${esc(projectName)} is easy to use.${scale2}</div>
    `))
  }

  if (blocks.ueq) {
    const pairs = [
      ['obstructive','supportive'],['complicated','easy'],['inefficient','efficient'],['confusing','clear'],
      ['boring','exciting'],['not interesting','interesting'],['conventional','inventive'],['usual','leading edge'],
    ]
    sections.push(buildSection('User Experience Questionnaire (UEQ — Short)', `
      <p><em>For each pair of words, mark the position that best describes your impression of the product.</em></p>
      ${pairs.map(([l,r],i)=>`<div class="question">${i+1}. ${esc(l)} <span style="display:inline-flex;gap:6px;margin:0 6px">${[1,2,3,4,5,6,7].map(()=>'<span style="display:inline-block;width:16px;height:16px;border:1px solid #999;border-radius:50%"></span>').join('')}</span> ${esc(r)}</div>`).join('')}
    `))
  }

  if (blocks.quis) {
    const items = [
      'How would you rate the overall quality of this system?',
      'How would you rate the ease of use of the system?',
      'How would you rate the screen layout?',
      'How would you rate the system terminology?',
      'How would you rate the information provided by the system?',
    ]
    sections.push(buildSection('QUIS (Selected Items)', `
      <p><em>Rate each item from 1 (Terrible) to 9 (Wonderful).</em></p>
      ${items.map((item,i)=>`<div class="question">${i+1}. ${esc(item)}<div class="scale">${[1,2,3,4,5,6,7,8,9].map(n=>`<span>${n}</span>`).join('')}</div></div>`).join('')}
    `))
  }

  if (blocks.pssuq) {
    const items = [
      'Overall, I am satisfied with how easy it is to use this system.',
      'It was simple to use this system.',
      'I was able to complete the tasks and scenarios quickly using this system.',
      'I felt comfortable using this system.',
      'It was easy to learn to use this system.',
      'The information provided with this system was clear.',
      'It was easy to find the information I needed.',
      'The information provided for the system was effective in helping me complete the tasks.',
      'The organization of information on the system screens was clear.',
      'The interface of this system was pleasant.',
    ]
    sections.push(buildSection('PSSUQ (Selected Items)', `
      <p><em>Rate each item from 1 (Strongly Agree) to 7 (Strongly Disagree). N/A if not applicable.</em></p>
      ${items.map((item,i)=>`<div class="question">${i+1}. ${esc(item)}<div class="scale">${[1,2,3,4,5,6,7].map(n=>`<span>${n}</span>`).join('')}<span>N/A</span></div></div>`).join('')}
    `))
  }

  if (blocks.attrakDiff) {
    const pairs2 = [
      ['technical','human'],['complicated','simple'],['impractical','practical'],['cumbersome','straightforward'],
      ['exciting','dull'],['interesting','boring'],['expensive','cheap'],['innovative','conservative'],
    ]
    sections.push(buildSection('AttrakDiff (Selected Items)', `
      <p><em>Mark the position that best describes the product for each pair.</em></p>
      ${pairs2.map(([l,r],i)=>`<div class="question">${i+1}. ${esc(l)} <span style="display:inline-flex;gap:6px;margin:0 6px">${[1,2,3,4,5,6,7].map(()=>'<span style="display:inline-block;width:16px;height:16px;border:1px solid #999;border-radius:50%"></span>').join('')}</span> ${esc(r)}</div>`).join('')}
    `))
  }

  if (blocks.suprQ) {
    const suprItems = [
      'This website is easy to use.',
      'This website is easy to navigate.',
      'The information on this website is credible.',
      'The information on this website is trustworthy.',
      'I will likely visit this website in the future.',
      'I would recommend this website to others.',
      'This website is visually appealing.',
      'This website has a clean and simple presentation.',
    ]
    const scale5 = '<div class="scale"><span>1<br/>Strongly Disagree</span><span>2</span><span>3</span><span>4</span><span>5<br/>Strongly Agree</span></div>'
    sections.push(buildSection('SUPR-Q', `
      <p><em>Rate each statement from 1 (Strongly Disagree) to 5 (Strongly Agree).</em></p>
      ${suprItems.map((item,i)=>`<div class="question">${i+1}. ${esc(item)}${scale5}</div>`).join('')}
    `))
  }

  if (blocks.nasaTlx) {
    const tlxItems = [
      ['Mental Demand','How mentally demanding was the task?'],
      ['Physical Demand','How physically demanding was the task?'],
      ['Temporal Demand','How hurried or rushed was the pace of the task?'],
      ['Performance','How successful were you in accomplishing the task?'],
      ['Effort','How hard did you have to work to accomplish the task?'],
      ['Frustration','How insecure, discouraged, irritated, stressed, and annoyed were you?'],
    ]
    sections.push(buildSection('NASA Task Load Index (NASA-TLX)', `
      <p><em>For each scale, mark a value from 0 (Low) to 100 (High).</em></p>
      ${tlxItems.map(([title,desc])=>`<div class="question"><strong>${esc(title)}</strong> — ${esc(desc)}<div class="scale"><span>0<br/>Low</span><span style="margin-left:auto">100<br/>High</span></div>${lines(1)}</div>`).join('')}
    `))
  }

  if (blocks.csat) {
    sections.push(buildSection('Customer Satisfaction Score (CSAT)', `
      <div class="question">How satisfied are you with your experience today?</div>
      <div class="scale">
        <span>1<br/>Very Unsatisfied</span><span>2<br/>Unsatisfied</span><span>3<br/>Neutral</span><span>4<br/>Satisfied</span><span>5<br/>Very Satisfied</span>
      </div>
      <div class="question">Please tell us why you gave this rating:</div>
      ${lines(3)}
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

// ─── Constants ───────────────────────────────────────────────────────────────

const TESTING_METHODS = [
  'Think-aloud',
  'Task-Success-Rate',
  'System Usability Scale',
  'Remote Usability Testing',
  'A/B Testing',
]

const PREPARE_CONTINUE_ACTIONS = [
  'Choose standardized questionnaire',
  'Generate questionnaire',
  'Moderate Testing',
  'Analyze Testing',
  'Complete Phase',
]

const DEFAULT_TESTING_ACTIONS = ['Create Prototype', 'Prepare Usability Testing', 'Complete Testing']

// ─── Page component ──────────────────────────────────────────────────────────

export default function TestingPage() {
  const { project, entries, loading, addEntry, completePhase, projectId } = usePhase('testing')
  const completionPosted = useRef(false)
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
      completionPosted.current = false
      return
    }

    // Generic questionnaire must be checked BEFORE pendingQuestionnaireGoal
    // so clicking the button while goal-input is pending doesn't get treated as goal text
    if (action === '__genericQuestionnaire__' || action === 'Generate generic questionnaire') {
      setPendingQuestionnaireGoal(false)
      await addEntry({ role: 'user', content: 'Generate a generic questionnaire' })
      const genericBlocks: UsabilityBlocks = {
        preTesting: true,
        taskScenarios: true,
        thinkAloud: false,
        postTaskRating: true,
        openFeedback: true,
        observationNotes: true,
        sus: false,
        nps: false,
        umuxLite: false,
        ueq: false,
        quis: false,
        pssuq: false,
        attrakDiff: false,
        suprQ: false,
        nasaTlx: false,
        csat: false,
      }
      await addEntry({
        role: 'assistant',
        heading: '📋 Generic Usability Test Questionnaire',
        content: `Here is a ready-to-use generic usability test questionnaire. It covers the most important sections for a standard moderated usability test session:

• **Pre-Testing Questions** — demographics and prior experience
• **Task Scenarios** — structured task descriptions with space for observations
• **Post-Task Rating (SEQ)** — 1–7 difficulty scale after each task
• **Open Feedback** — what participants liked, found confusing, and would change
• **Moderator Observation Notes** — structured sheet for session notes

Download the questionnaire below, print one copy per participant, and you're ready to go.`,
        researchContent: buildUsabilityQuestionnaireHtml(genericBlocks, project?.name ?? 'Untitled Project'),
        researchLabel: 'Generic_Usability_Questionnaire.pdf',
        isOutcome: true,
        actions: ['Generate questionnaire', 'Moderate Testing', 'Analyze Testing', 'Complete Phase'],
      })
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
          actions: ['Moderate Testing', 'Analyze Testing', 'Generate questionnaire'],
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
        actions: ['Prepare Usability Testing', 'Complete Phase'],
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
        learnMoreActions: TESTING_METHODS,
        actions: PREPARE_CONTINUE_ACTIONS,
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
        learnMoreActions: TESTING_METHODS.filter(m => m !== 'Think-aloud'),
        actions: PREPARE_CONTINUE_ACTIONS,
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
        learnMoreActions: TESTING_METHODS.filter(m => m !== 'Task-Success-Rate'),
        actions: PREPARE_CONTINUE_ACTIONS,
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
        learnMoreActions: TESTING_METHODS.filter(m => m !== 'System Usability Scale'),
        actions: PREPARE_CONTINUE_ACTIONS,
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
        learnMoreActions: TESTING_METHODS.filter(m => m !== 'Remote Usability Testing'),
        actions: PREPARE_CONTINUE_ACTIONS,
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
        learnMoreActions: TESTING_METHODS.filter(m => m !== 'A/B Testing'),
        actions: PREPARE_CONTINUE_ACTIONS,
      })
      return
    }

    if (action === 'Choose standardized questionnaire' || action === 'Select Standardized Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Choose standardized questionnaire',
        isOutcome: true,
        content: `User experience is often difficult to measure because it mainly relies on subjective sensations and perceptions. Standardized questionnaires give you **measurable results** which you can later use as arguments in professional discussions. They have been scientifically validated and are understandable for test subjects.

**Here is a selection of standardized questionnaires:**

• **System Usability Score (SUS):** 10 questions about usability in general
• **Usability Metric for User Experience (UMUX-Lite):** Shorter alternative for SUS
• **User Experience Questionnaire (UEQ):** 26 either-or characteristic traits to measure UX quality
• **Questionnaire for User Interaction Satisfaction (QUIS):** 27 questions about rating of interface usability
• **Post-Study System Usability Questionnaire (PSSUQ):** 16 items covering system usefulness and interface quality
• **AttrakDiff:** 28 either-or characteristic items to measure Attractiveness and quality
• **SUPR-Q:** 8 questions about usability, loyalty, and trust
• **NASA Task Load Index (NASA-TLX):** 6 questions about workload
• **Single Ease Question (SEQ):** 1 question about the simplicity of a user task
• **Net Promoter Score (NPS):** 1 question about recommendation likelihood
• **CSAT:** 1 question about customer satisfaction

Use the selected questionnaire across multiple testings in order to be able to substantiate your findings over time.

Do you want me to go into a specific questionnaire? No problem — click on one of the questionnaire names in "Learn more" to understand it better, or click **Let's go!** to start building your questionnaire now.`,
        learnMoreActions: ['SUS', 'UMUX-Lite', 'UEQ', 'QUIS', 'PSSUQ', 'AttrakDiff', 'SUPR-Q', 'NASA-TLX', 'SEQ', 'NPS', 'CSAT'],
        actions: ['Generate questionnaire', ...PREPARE_CONTINUE_ACTIONS.filter(a => a !== 'Choose standardized questionnaire')],
      })
      return
    }

    // Individual standardized questionnaire deep-dives
    const STANDARDIZED_Q_INFO: Record<string, { heading: string; content: string }> = {
      'SUS': {
        heading: '📊 System Usability Scale (SUS)',
        content: `SUS is a 10-item, 5-point Likert scale questionnaire — the most widely used usability instrument in the world.

**How it works:**
• 5 positively worded items (e.g. "I thought the system was easy to use")
• 5 negatively worded items (e.g. "I found the system unnecessarily complex")
• Alternating positive/negative reduces response bias

**Scoring:**
• (sum of odd-item scores − 5) + (25 − sum of even-item scores) × 2.5
• Score range: 0–100 (not a percentage)
• ≥ 68: above average · ≥ 80: excellent · ≥ 90: world-class

**When to use:** After any usability test session. Takes < 5 minutes.`,
      },
      'UMUX-Lite': {
        heading: '⚡ UMUX-Lite',
        content: `UMUX-Lite is a 2-item usability measure derived from the 8-item UMUX.

**The 2 items:**
1. "[This system's] capabilities meet my requirements."
2. "[This system] is easy to use."

**Scoring:** Responses on a 7-point Likert scale. Linear formula converts to a 0–100 score that correlates strongly with SUS.

**When to use:** Where a full SUS would be too long (longitudinal tracking, NPS-style benchmarking, post-sprint check-ins).`,
      },
      'UEQ': {
        heading: '🎭 User Experience Questionnaire (UEQ)',
        content: `UEQ uses 26 bipolar word pairs (e.g., "complicated ↔ simple") rated on a 7-point scale.

**Six dimensions measured:**
• Attractiveness · Perspicuity · Efficiency · Dependability (pragmatic quality)
• Stimulation · Novelty (hedonic quality)

**Benchmark:** Compare your product against 246 products in the UEQ dataset.

**When to use:** When you want to distinguish between task-based usability and emotional user experience. Takes ~5 min.`,
      },
      'QUIS': {
        heading: '🖥️ QUIS — Questionnaire for User Interface Satisfaction',
        content: `QUIS has 27 hierarchical items covering: overall reactions, screen design, terminology, system information, and learning.

**Subscales:** Overall · Screen · Terminology · System information · Learning

**Scoring:** 9-point scale per item.

**When to use:** In-depth evaluation of complex information-heavy systems. Particularly suited for lab studies.`,
      },
      'PSSUQ': {
        heading: '🔬 PSSUQ — Post-Study System Usability Questionnaire',
        content: `PSSUQ has 16 items across three subscales administered at the end of a usability study.

**Subscales:**
• System Usefulness (8 items)
• Information Quality (4 items)
• Interface Quality (4 items)

**Scoring:** 7-point scale. Lower scores = better usability.

**When to use:** Lab-based evaluations where you want subscale diagnostics beyond a single score.`,
      },
      'AttrakDiff': {
        heading: '✨ AttrakDiff',
        content: `AttrakDiff uses 28 bipolar word pairs to measure the overall appeal of an interactive product.

**Four dimensions:**
• Pragmatic Quality (PQ) — usefulness, usability
• Hedonic Quality — Stimulation (HQ-S) — novelty, interest
• Hedonic Quality — Identity (HQ-I) — prestige, brand
• Attractiveness (ATT) — overall appeal

**When to use:** When emotional and aesthetic dimensions of UX matter (consumer apps, brand-sensitive products).`,
      },
      'SUPR-Q': {
        heading: '🌐 SUPR-Q',
        content: `SUPR-Q (Standardized User Experience Percentile Rank Questionnaire) has 8 items for websites.

**Four dimensions:** Usability · Credibility/Trust · Loyalty · Appearance

**Scoring:** Composite score produces a percentile rank against a database of 150+ websites.

**When to use:** Website benchmarking and competitive comparison. Compare your site's UX to industry baselines.`,
      },
      'NASA-TLX': {
        heading: '🚀 NASA Task Load Index (NASA-TLX)',
        content: `NASA-TLX measures perceived workload via 6 subscales.

**Subscales:** Mental Demand · Physical Demand · Temporal Demand · Performance · Effort · Frustration

**Method:** Each subscale rated 0–100. Weighted by pairwise comparisons (Raw TLX skips this step).

**When to use:** Task-heavy interfaces (professional tools, medical devices, control systems). Does not measure usability per se — measures cognitive load.`,
      },
      'SEQ': {
        heading: '1️⃣ Single Ease Question (SEQ)',
        content: `SEQ is a single 7-point scale administered after each task.

**The question:** "Overall, how would you rate the difficulty of this task?"
(1 = Very Difficult → 7 = Very Easy)

**Benchmark:** Mean score of 5.5 is typical for usable systems.

**When to use:** After every task in a usability test to track per-task difficulty. Very low overhead, high reliability.`,
      },
      'NPS': {
        heading: '⭐ Net Promoter Score (NPS)',
        content: `NPS measures loyalty with a single question on a 0–10 scale.

**The question:** "How likely are you to recommend [product] to a friend or colleague?"

**Scoring:**
• 0–6: Detractors · 7–8: Passives · 9–10: Promoters
• NPS = % Promoters − % Detractors (range: −100 to +100)

**When to use:** Longitudinal brand and loyalty tracking. Requires ≥ 20 responses for statistical meaning. Does not measure usability directly.`,
      },
      'CSAT': {
        heading: '😊 CSAT — Customer Satisfaction Score',
        content: `CSAT captures immediate satisfaction with a single question.

**The question:** "How satisfied were you with [product/feature/task]?" (1–5 scale)

**Scoring:** % of respondents who answered 4 or 5 = your CSAT score

**When to use:** Quick pulse checks after a specific interaction or feature. Always pair with an open-ended follow-up ("Why did you give this rating?") for qualitative context.`,
      },
    }

    if (action in STANDARDIZED_Q_INFO) {
      const info = STANDARDIZED_Q_INFO[action]
      await addEntry({
        role: 'assistant',
        heading: info.heading,
        isOutcome: true,
        content: info.content,
        learnMoreActions: Object.keys(STANDARDIZED_Q_INFO).filter(k => k !== action),
        actions: ['Generate questionnaire', 'Moderate Testing', 'Analyze Testing', 'Complete Phase'],
      })
      return
    }

    if (action === 'Generate questionnaire' || action === 'Generate Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: '📝 Generate Questionnaire',
        content: 'What are the major goals of your usability testing? Describe what you want to find out — I will suggest the best building blocks for your questionnaire.',
        actions: ['Generate generic questionnaire'],
      })
      setPendingQuestionnaireGoal(true)
      return
    }

    if (action === 'Moderate Testing' || action === 'Moderate Usability Testing') {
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
        actions: ['Analyze Testing', 'Complete Phase'],
      })
      return
    }

    if (action === 'Analyze Testing' || action === 'Analyze Usability Testing' || action === 'Evaluate Usability Testing') {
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
        actions: ['Complete Phase'],
      })
      return
    }

    if (action === 'Complete Testing' || action === 'Complete Phase' || action === 'Complete Development Process') {
      if (completionPosted.current) return
      completionPosted.current = true

      await addEntry({ role: 'user', content: 'Complete Phase' })

      // Latest questionnaire artifact
      const questionnaireEntries = entries.filter(e => e.researchContent && e.researchLabel)
      const latestQuestionnaire = questionnaireEntries[questionnaireEntries.length - 1]

      // Standardized questionnaire entries
      const stdQNames = ['SUS','UMUX-Lite','UEQ','QUIS','PSSUQ','AttrakDiff','SUPR-Q','NASA-TLX','SEQ','NPS','CSAT']
      const stdQEntries = entries.filter(e =>
        e.isOutcome && e.heading && stdQNames.some(q => e.heading!.includes(q))
      )
      const latestStdQ = stdQEntries[stdQEntries.length - 1]

      const summaryLines: string[] = [
        `You have completed the Testing phase! Your usability test is prepared and ready to run.`,
        ``,
      ]

      if (latestQuestionnaire) {
        summaryLines.push(`**📋 Questionnaire ready for download**`)
        summaryLines.push(`• ${latestQuestionnaire.researchLabel ?? 'Usability Questionnaire'}`)
        summaryLines.push(``)
      }

      if (latestStdQ) {
        summaryLines.push(`**📊 Recommended standardized questionnaire**`)
        summaryLines.push(`• ${latestStdQ.heading}`)
        summaryLines.push(``)
        const previewLines = latestStdQ.content.split('\n').filter(Boolean).slice(0, 3)
        previewLines.forEach(l => summaryLines.push(l))
        summaryLines.push(``)
      }

      summaryLines.push(`💡 Run your tests, collect the data, and use the insights to iterate on your design.`)

      const summaryArtifacts = questionnaireEntries.map(e => ({
        heading: e.heading ?? 'Questionnaire',
        researchContent: e.researchContent!,
        researchLabel: e.researchLabel ?? 'Questionnaire.pdf',
      }))

      await addEntry({
        role: 'assistant',
        heading: '✅ Testing — complete',
        content: summaryLines.join('\n'),
        isOutcome: true,
        summarySectionArtifacts: summaryArtifacts.length > 0 ? summaryArtifacts : undefined,
        actions: ['View total project summary', 'Go to start screen'],
      })

      void completePhase()
      return
    }

    if (action === 'View total project summary') {
      window.location.href = `/${projectId}/complete`
      return
    }

    if (action === 'Go to start screen') {
      window.location.href = '/'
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
