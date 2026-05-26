# Testing Phase — Full Build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the full Testing phase: standardized questionnaire selection, building-block questionnaire generator with PDF download, and AI freetext integration.

**Architecture:** New `UsabilityQuestionnaire` component (checkbox builder) renders inline via `showUsabilityQuestionnaire` flag on `ChatEntry`. `testing.tsx` gains `askAI()`, `projectContext`, `buildUsabilityQuestionnaireHtml()`, and a full `handleAction` routing. Pattern mirrors the Design phase's `ConceptSheetQuestionnaire` + `ConceptSheet` pattern exactly.

**Tech Stack:** React, TypeScript, Next.js 16, Tailwind/inline CSS, existing `/api/chat` endpoint, `iframePrint` PDF pattern.

---

## File Map

| File | Change |
|---|---|
| `types/project.ts` | Add `UsabilityBlocks` interface; add `showUsabilityQuestionnaire?: boolean` to `ChatEntry` |
| `components/UsabilityQuestionnaire.tsx` | **New** — building block checkbox UI |
| `components/ChatMessage.tsx` | Add import + render `UsabilityQuestionnaire` when `entry.showUsabilityQuestionnaire` |
| `pages/[projectId]/testing.tsx` | Full replacement: `buildUsabilityQuestionnaireHtml`, `askAI`, `projectContext`, full `handleAction` |

---

## Task 1: Add `UsabilityBlocks` type and `showUsabilityQuestionnaire` to `ChatEntry`

**Files:**
- Modify: `types/project.ts`

- [ ] **Step 1: Add `UsabilityBlocks` interface**

In `types/project.ts`, find the `ConceptSheetAnswers` interface. After it, add:

```ts
export interface UsabilityBlocks {
  preTesting: boolean
  taskScenarios: boolean
  thinkAloud: boolean
  postTaskRating: boolean
  sus: boolean
  nps: boolean
  openFeedback: boolean
  observationNotes: boolean
}
```

- [ ] **Step 2: Add `showUsabilityQuestionnaire` to `ChatEntry`**

In `types/project.ts`, find the `ChatEntry` interface. It already has `showConceptQuestionnaire?: boolean`. Add after it:

```ts
  showUsabilityQuestionnaire?: boolean
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors

- [ ] **Step 4: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add types/project.ts && git commit -m "feat(testing): add UsabilityBlocks type and showUsabilityQuestionnaire to ChatEntry

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 2: Create `UsabilityQuestionnaire` component

**Files:**
- Create: `components/UsabilityQuestionnaire.tsx`

Reference pattern: `components/ConceptSheetQuestionnaire.tsx` (checkbox/form inside a chat bubble)

- [ ] **Step 1: Create the file**

```tsx
// components/UsabilityQuestionnaire.tsx
import React, { useState } from 'react'
import type { UsabilityBlocks } from '../types/project'

const BLOCKS: { key: keyof UsabilityBlocks; label: string; description: string; defaultOn: boolean }[] = [
  { key: 'preTesting',       label: 'Pre-test questions',       description: 'Background, role, and usage frequency of participants',          defaultOn: true  },
  { key: 'taskScenarios',    label: 'Task scenarios',           description: 'Describe product tasks for participants to complete',             defaultOn: true  },
  { key: 'thinkAloud',       label: 'Think-aloud instruction',  description: 'Standard prompt asking participants to verbalise their thoughts', defaultOn: true  },
  { key: 'postTaskRating',   label: 'Post-task rating',         description: '1–7 Single Ease Question (SEQ) after each task',                 defaultOn: true  },
  { key: 'sus',              label: 'SUS scale',                description: '10-item System Usability Scale — gold standard for usability',   defaultOn: true  },
  { key: 'nps',              label: 'NPS question',             description: '0–10 Net Promoter Score — measures likelihood to recommend',     defaultOn: false },
  { key: 'openFeedback',     label: 'Open feedback questions',  description: 'What did you like, dislike, and what would you change?',         defaultOn: true  },
  { key: 'observationNotes', label: 'Observation notes',        description: 'Blank section for moderator notes during the session',           defaultOn: false },
]

function defaultBlocks(): UsabilityBlocks {
  return Object.fromEntries(BLOCKS.map(b => [b.key, b.defaultOn])) as UsabilityBlocks
}

interface Props {
  onSubmit: (blocks: UsabilityBlocks) => void
  onSkip: () => void
}

export default function UsabilityQuestionnaire({ onSubmit, onSkip }: Props) {
  const [blocks, setBlocks] = useState<UsabilityBlocks>(defaultBlocks)

  function toggle(key: keyof UsabilityBlocks) {
    setBlocks(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const anySelected = Object.values(blocks).some(Boolean)

  return (
    <div className="w-full" style={{ maxWidth: 520 }}>
      <p className="text-sm mb-4" style={{ color: '#a0a6bc' }}>
        Select the sections to include in your usability test questionnaire. Checked items are recommended for most projects.
      </p>

      <div className="flex flex-col gap-2 mb-5">
        {BLOCKS.map(block => (
          <label
            key={block.key}
            className="flex items-start gap-3 px-4 py-3 rounded-xl cursor-pointer transition-colors"
            style={{
              background: blocks[block.key] ? 'rgba(52,211,153,0.08)' : 'var(--color-surface-2)',
              border: `1.5px solid ${blocks[block.key] ? 'rgba(52,211,153,0.4)' : 'var(--color-border)'}`,
            }}
          >
            <input
              type="checkbox"
              checked={blocks[block.key]}
              onChange={() => toggle(block.key)}
              className="mt-0.5 accent-emerald-400 flex-shrink-0"
            />
            <div>
              <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>{block.label}</p>
              <p className="text-xs mt-0.5" style={{ color: '#8b91a8' }}>{block.description}</p>
            </div>
          </label>
        ))}
      </div>

      <div className="rounded-xl px-4 py-3 mb-5" style={{ background: 'rgba(99,102,241,0.08)', border: '1.5px solid rgba(99,102,241,0.25)' }}>
        <p className="text-xs font-semibold mb-0.5" style={{ color: '#a5b4fc' }}>💡 Recommendation</p>
        <p className="text-xs" style={{ color: '#8b91a8' }}>
          For most digital product tests, the <strong style={{ color: '#c0c4d6' }}>SUS scale</strong> combined with <strong style={{ color: '#c0c4d6' }}>task scenarios</strong> and <strong style={{ color: '#c0c4d6' }}>open feedback</strong> gives the best signal-to-effort ratio.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={() => onSubmit(blocks)}
          disabled={!anySelected}
          className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
          style={{
            background: anySelected ? 'var(--color-accent)' : 'var(--color-surface-2)',
            color: anySelected ? '#fff' : '#5a5f78',
            cursor: anySelected ? 'pointer' : 'not-allowed',
          }}
        >
          Generate Questionnaire →
        </button>
        <button
          onClick={onSkip}
          className="px-4 py-3 rounded-xl text-sm transition-colors"
          style={{ color: '#5a5f78', background: 'transparent' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#a0a6bc')}
          onMouseLeave={e => (e.currentTarget.style.color = '#5a5f78')}
        >
          Skip
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors

- [ ] **Step 3: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add components/UsabilityQuestionnaire.tsx && git commit -m "feat(testing): add UsabilityQuestionnaire building-block selector component

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 3: Wire `UsabilityQuestionnaire` into `ChatMessage.tsx`

**Files:**
- Modify: `components/ChatMessage.tsx`

- [ ] **Step 1: Add import**

At the top of `ChatMessage.tsx`, alongside the existing component imports (near `ConceptSheetQuestionnaire`), add:

```ts
import UsabilityQuestionnaire from './UsabilityQuestionnaire'
```

- [ ] **Step 2: Add render branch**

In `ChatMessage.tsx`, find the existing block:

```tsx
      {entry.showConceptQuestionnaire ? (
        <ConceptSheetQuestionnaire
          onSubmit={(answers) => onAction(`__conceptSubmit__:${JSON.stringify(answers)}`)}
          onSkip={() => onAction('Define features')}
        />
      ) : entry.showQuestionnaire ? (
```

Replace with:

```tsx
      {entry.showConceptQuestionnaire ? (
        <ConceptSheetQuestionnaire
          onSubmit={(answers) => onAction(`__conceptSubmit__:${JSON.stringify(answers)}`)}
          onSkip={() => onAction('Define features')}
        />
      ) : entry.showUsabilityQuestionnaire ? (
        <UsabilityQuestionnaire
          onSubmit={(blocks) => onAction(`__usabilitySubmit__:${JSON.stringify(blocks)}`)}
          onSkip={() => onAction('Moderate Usability Testing')}
        />
      ) : entry.showQuestionnaire ? (
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors

- [ ] **Step 4: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add components/ChatMessage.tsx && git commit -m "feat(testing): render UsabilityQuestionnaire in ChatMessage

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

## Task 4: Build `testing.tsx` — full replacement

**Files:**
- Modify: `pages/[projectId]/testing.tsx`

- [ ] **Step 1: Replace the entire file with the implementation below**

```tsx
import React, { useEffect, useMemo, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'
import { readApiError } from '../../lib/apiError'
import { stripMarkdown } from '../../lib/stripMarkdown'
import type { ChatMessage as APIChatMessage, ChatResponse, UsabilityBlocks } from '../../types/project'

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

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_TESTING_ACTIONS = ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase']
const STANDARDIZED_QUESTIONNAIRES = ['Learn more about SUS', 'Learn more about UMUX', 'Learn more about NPS', 'Learn more about UEQ', 'Learn more about AttrakDiff']

// ─── Page component ──────────────────────────────────────────────────────────

export default function TestingPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('testing')
  const [view, setView] = useState<'chat' | 'summary'>('chat')
  const [thinking, setThinking] = useState(false)

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: '🧪 Testing',
        isAdapted: true,
        content: `Let's go! 🏁

You've designed your product — now it's time to validate it with real users.

The goal of the Testing phase is to find problems early, before expensive development, and gather evidence that your design actually works.

**Tips**
• Test with 5 users — you'll find ~85% of usability issues
• Watch what users *do*, not just what they say
• Stay neutral: you're testing the product, not the user

How would you like to start?`,
        actions: ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  const summaryInsights = useMemo(() =>
    entries
      .filter(e => e.isOutcome && !e.researchContent)
      .map(e => ({
        heading: e.heading ?? 'Finding',
        excerpt: (() => {
          const { stripMarkdown: strip } = require('../../lib/stripMarkdown') as { stripMarkdown: (t: string) => string }
          const plain = strip(e.content)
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
          actions: ['Moderate Usability Testing', 'Evaluate Usability Testing', 'Generate Questionnaire'],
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
        isAdapted: true,
        content: `A prototype lets you test your design before writing a single line of production code. The key is to use just enough fidelity to get real feedback.

**Recommended tools based on your project**
• **Figma** (figma.com) — Industry-standard interactive prototypes, collaborative, free tier available
• **Marvel** (marvelapp.com) — Quickly link static screens into clickable flows
• **Balsamiq** — Low-fidelity wireframes, great for early concept testing
• **Paper prototyping** — Fastest of all: sketch screens on paper, photograph, test

**Fidelity guide**
• Early stage: paper sketches or low-fi wireframes
• Concept validation: mid-fi wireframes (greyscale, no final copy)
• Usability testing: high-fi clickable prototype with final visuals

**Tip:** Match fidelity to your question. Testing navigation? Low-fi is enough. Testing microcopy and visual hierarchy? Go high-fi.`,
        actions: ['Prepare Usability Testing', 'Moderate Usability Testing', 'Evaluate Usability Testing', 'Complete Phase'],
      })
      return
    }

    if (action === 'Prepare Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Prepare Usability Testing',
        isAdapted: true,
        content: `Preparation is the most important part of a usability test. A well-prepared test produces clear, actionable findings.

**Recommended methods**
• Moderated in-person testing
• Moderated remote testing (Zoom + screen share)
• Unmoderated remote testing (Maze, UserTesting.com)
• Guerrilla testing (quick, informal, in public)

**Preparation checklist**
1. Define 2–4 test goals — what specific questions must you answer?
2. Recruit 5–8 participants matching your target group
3. Prepare a test script with tasks and a moderator guide
4. Create or select a questionnaire (SUS, custom)
5. Pilot test with 1 person before the main sessions

Do you want me to explain any of the methods in more detail?`,
        actions: ['Select Standardized Questionnaire', 'Generate Questionnaire', 'Moderate Usability Testing', 'Complete Phase'],
      })
      return
    }

    if (action === 'Select Standardized Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: '📊 Select Standardized Questionnaire',
        content: `Standardized questionnaires give you validated, comparable scores across tests. Choose based on what you want to measure.

**SUS — System Usability Scale** · 10 items · ~2 min
The gold standard for usability. Gives a score 0–100. Widely used, well-researched. Best for: most digital products.

**UMUX — Usability Metric for User Experience** · 4 items · ~1 min
A shorter, validated alternative to SUS. Correlates highly with SUS. Best for: quick check-ins, time-constrained tests.

**NPS — Net Promoter Score** · 1 item · ~30 sec
Measures likelihood to recommend (0–10). Simple but limited. Best for: loyalty and satisfaction snapshots.

**UEQ — User Experience Questionnaire** · 26 items · ~5 min
Measures 6 dimensions: attractiveness, perspicuity, efficiency, dependability, stimulation, novelty. Best for: in-depth UX evaluation.

**AttrakDiff** · 28 items · ~5 min
Measures pragmatic quality (usability) and hedonic quality (appeal). Best for: comparing before/after redesigns.

Want me to explain any of these in more detail, or would you like to build a custom questionnaire?`,
        actions: [...STANDARDIZED_QUESTIONNAIRES, 'Generate Questionnaire', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'Generate Questionnaire') {
      await addEntry({
        role: 'assistant',
        content: '',
        showUsabilityQuestionnaire: true,
      })
      return
    }

    if (action === 'Moderate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '🎙️ Moderate Usability Testing',
        isOutcome: true,
        content: `Moderation is a skill. Your goal is to learn, not to help.

**Before the session**
• Send participants an intro email with time, format, and consent info
• Prepare your test script and questionnaires
• Test your recording setup (if applicable)

**Opening the session**
1. Welcome the participant and explain the format
2. Emphasise: "We're testing the product, not you — there are no wrong answers"
3. Ask them to think aloud throughout
4. Obtain verbal or written consent to record

**During the session**
• Follow your script — give tasks one at a time
• Do NOT help when participants are stuck — observe and note
• Ask "What are you thinking?" if they go silent
• Note: what they say, what they do, where they hesitate or get confused
• Keep sessions to 30–60 minutes

**After each task**
• Ask the post-task rating question
• Note your observations before moving on

**Closing**
• Administer the SUS or other questionnaire
• Ask open feedback questions
• Thank the participant`,
        actions: ['Evaluate Usability Testing', 'Prepare Usability Testing', 'Complete Phase'],
      })
      return
    }

    if (action === 'Evaluate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: '🔍 Evaluate Usability Testing',
        isOutcome: true,
        content: `You've run your tests — now turn observations into insights.

**Step 1: Compile findings**
Collect all notes, recordings, and questionnaire scores in one place.

**Step 2: Calculate your SUS score** (if used)
For each participant: (sum of odd-numbered items − 5) + (25 − sum of even-numbered items), then × 2.5.
Average across all participants. Scores above 68 are above average; above 80 is excellent.

**Step 3: Rate severity**
• 🔴 Critical — blocks the user completely
• 🟠 Serious — causes significant struggle or error
• 🟡 Minor — causes minor annoyance or confusion

**Step 4: Cluster by theme**
Group findings using affinity mapping. Look for patterns across participants.

**Step 5: Prioritise fixes**
Address critical and serious issues before the next design iteration.

**Tip:** Upload your test notes or SUS scores and UXORA can help you identify patterns and calculate your final score.`,
        actions: ['Complete Phase', 'Prepare Usability Testing', 'Moderate Usability Testing'],
      })
      return
    }

    if (action === 'Complete Phase' || action === 'Complete Development Process') {
      setView('summary')
      completePhase().catch(console.error)
      return
    }

    // All standardized questionnaire deep-dives and freetext → AI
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
            Fantastic — you've completed the Testing phase! You now have a validated prototype, usability test results, and a prioritised list of improvements. This marks the end of your Design Thinking cycle.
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

          <div className="flex flex-col gap-3">
            <button
              onClick={() => completePhase('complete')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-accent)', color: '#fff' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
            >
              Complete Development Process →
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
```

**Important:** The `summaryInsights` memo above uses `require()` which is wrong. Replace that section with:

```ts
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
```

Also fix the imports — `ChatMessage as APIChatMessage` and `ChatResponse` come from `'../api/chat'`, NOT from `'../../types/project'`. Correct imports:

```ts
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'
import type { UsabilityBlocks } from '../../types/project'
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -30
```
Expected: no errors

- [ ] **Step 3: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/testing.tsx && git commit -m "feat(testing): build full Testing phase with questionnaire generator and AI

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```

---

## Self-Review Checklist (run before reporting done)

- [ ] `__usabilitySubmit__:` handler correctly parses JSON and calls `buildUsabilityQuestionnaireHtml`
- [ ] No block selected → Generate button disabled (handled in `UsabilityQuestionnaire.tsx`)
- [ ] `showUsabilityQuestionnaire: true` entry has no `heading` or `content` (renders only the component)
- [ ] PDF download works (entry has both `researchContent` and `researchLabel`)
- [ ] `STANDARDIZED_QUESTIONNAIRES` actions all fall through to `askAI()` at end of `handleAction`
- [ ] `summaryInsights` uses `stripMarkdown` (imported, not required)
- [ ] TypeScript: 0 errors
