# Design Phase — Generate Design Rework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the Design phase by removing the stray "Continue" action from design-method deep-dives, replacing the flat "Generate design" prompt with a 3-way branch (Generate concrete design / Get design proposals / Get inspiration list), implementing the Design_6 questionnaire form for "Generate concrete design" with PNG download output, and converting the phase completion to the inline summary-as-chat-message pattern.

**Architecture:** A new `DesignQuestionnaire` component (mirroring `ConceptSheetQuestionnaire`) captures the 9-field Design_6 questionnaire. A new `/api/generate-design` API route accepts the answers, calls the text AI to produce a structured wireframe spec, and returns it as rich HTML. The rendered spec is downloadable as PNG via `html-to-image`. The design phase's `view === 'summary'` separate render branch is removed; completion injects an inline summary chat message exactly as Understand/Define/Ideation phases do.

**Tech Stack:** Next.js 16, React 19, TypeScript 6, `html-to-image` (new dep), OpenAI-compatible AI client (OpenCode/Groq), `pptxgenjs` (existing, not used here), `localforage` (existing, phase storage)

---

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `types/project.ts` | Modify | Add `showDesignQuestionnaire?: boolean` + `DesignQuestionnaireAnswers` type to `ChatEntry` |
| `components/DesignQuestionnaire.tsx` | **Create** | 9-field form matching Design_6; calls `onSubmit(answers)` |
| `components/ChatMessage.tsx` | Modify | Handle `showDesignQuestionnaire` like `showConceptQuestionnaire` |
| `pages/api/generate-design.ts` | **Create** | API route: takes `DesignQuestionnaireAnswers` + context, returns spec HTML + heading |
| `pages/[projectId]/design.tsx` | Modify | Remove "Continue" action, add 3-way Generate branch, handle questionnaire submit, remove `view==='summary'`, inject inline completion summary |

---

## Task 1: Add `DesignQuestionnaireAnswers` type and `showDesignQuestionnaire` flag

**Files:**
- Modify: `types/project.ts`

- [ ] **Step 1: Add the type**

Open `types/project.ts`. After the `ConceptSheetAnswers` interface (line ~87), add:

```typescript
export interface DesignQuestionnaireAnswers {
  whatToDesign: string
  whoUsesIt: string
  problemsToSolve: string
  tasksInArea: string
  specificElements: string
  arrangementPreferences: string
  designRequirements: string
  proposalForm: string
  useStyleGuide: 'yes' | 'no' | ''
}
```

- [ ] **Step 2: Add `showDesignQuestionnaire` to `ChatEntry`**

In `types/project.ts`, find the `ChatEntry` interface. Add after `showUsabilityQuestionnaire`:

```typescript
  showDesignQuestionnaire?: boolean
```

- [ ] **Step 3: Verify TypeScript**

Run: `cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npx tsc --noEmit 2>&1`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add types/project.ts
git commit -m "feat(types): add DesignQuestionnaireAnswers and showDesignQuestionnaire flag"
```

---

## Task 2: Create `DesignQuestionnaire` component

**Files:**
- Create: `components/DesignQuestionnaire.tsx`

- [ ] **Step 1: Create the file**

Create `components/DesignQuestionnaire.tsx` with this full content:

```tsx
import React, { useState } from 'react'
import type { DesignQuestionnaireAnswers } from '../types/project'

interface Props {
  onSubmit: (answers: DesignQuestionnaireAnswers) => void
  onSkip: () => void
}

const EMPTY: DesignQuestionnaireAnswers = {
  whatToDesign: '',
  whoUsesIt: '',
  problemsToSolve: '',
  tasksInArea: '',
  specificElements: '',
  arrangementPreferences: '',
  designRequirements: '',
  proposalForm: '',
  useStyleGuide: '',
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  borderRadius: 12,
  border: '1px solid var(--color-border)',
  background: 'var(--color-surface-2)',
  color: 'var(--color-text)',
  padding: '12px 14px',
  outline: 'none',
}

const SKIP_STYLE: React.CSSProperties = {
  borderRadius: 999,
  border: '1px solid var(--color-border)',
  background: 'transparent',
  color: 'var(--color-muted)',
  fontSize: 12,
  fontWeight: 600,
  padding: '6px 10px',
  cursor: 'pointer',
}

const fields: Array<{
  key: keyof Omit<DesignQuestionnaireAnswers, 'useStyleGuide'>
  label: string
  placeholder: string
}> = [
  {
    key: 'whatToDesign',
    label: 'What exactly should be designed?',
    placeholder: 'e.g., login, onboarding, homepage, dashboard, profile area, admin area',
  },
  {
    key: 'whoUsesIt',
    label: 'Who uses the function?',
    placeholder: 'e.g., Beginners, advanced users, experts',
  },
  {
    key: 'problemsToSolve',
    label: 'Which problems or needs is the function supposed to solve?',
    placeholder: 'Describe the user problem or need',
  },
  {
    key: 'tasksInArea',
    label: 'Which tasks should be solved in this area?',
    placeholder: 'e.g., change rights, add users, create dashboard, share element, favourite',
  },
  {
    key: 'specificElements',
    label: 'Which specific elements should be present?',
    placeholder: 'e.g., search field, filter, call-to-action button',
  },
  {
    key: 'arrangementPreferences',
    label: 'Are there specific preferences for the arrangement of elements and functions?',
    placeholder: 'e.g., CTA button at the bottom right',
  },
  {
    key: 'designRequirements',
    label: 'Should special design requirements be considered?',
    placeholder: 'e.g., Accessibility, WCAG, specific colors',
  },
  {
    key: 'proposalForm',
    label: 'In what form would you like to receive your proposal?',
    placeholder: 'e.g., Wireframe, mockup, individual screens, flows',
  },
]

export default function DesignQuestionnaire({ onSubmit, onSkip }: Props) {
  const [answers, setAnswers] = useState<DesignQuestionnaireAnswers>(EMPTY)

  function set(key: keyof DesignQuestionnaireAnswers, value: string) {
    setAnswers(prev => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    onSubmit(answers)
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p className="text-sm" style={{ color: 'var(--color-muted)', margin: 0 }}>
        Before we start, I need some information to generate design proposals for you. Skip any question that does not apply.
      </p>

      {fields.map(field => (
        <div key={field.key}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <label className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
              {field.label}
            </label>
            <button
              type="button"
              style={SKIP_STYLE}
              onClick={() => set(field.key, '')}
            >
              Skip
            </button>
          </div>
          <input
            type="text"
            value={answers[field.key]}
            onChange={e => set(field.key, e.target.value)}
            placeholder={field.placeholder}
            style={INPUT_STYLE}
          />
        </div>
      ))}

      {/* Style guide Yes/No */}
      <div>
        <p className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
          Do you want me to create the design proposals in your style guide?
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          {(['yes', 'no'] as const).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => set('useStyleGuide', option)}
              style={{
                padding: '8px 22px',
                borderRadius: 999,
                border: `1.5px solid ${answers.useStyleGuide === option ? 'var(--color-accent)' : 'var(--color-border)'}`,
                background: answers.useStyleGuide === option ? 'rgba(108,99,255,0.15)' : 'transparent',
                color: answers.useStyleGuide === option ? 'var(--color-accent)' : 'var(--color-muted)',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        <button
          type="submit"
          style={{
            flex: 1,
            padding: '12px 20px',
            borderRadius: 12,
            border: 'none',
            background: 'var(--color-accent)',
            color: '#fff',
            fontWeight: 700,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Generate design
        </button>
        <button
          type="button"
          onClick={onSkip}
          style={{
            padding: '12px 20px',
            borderRadius: 12,
            border: '1px solid var(--color-border)',
            background: 'transparent',
            color: 'var(--color-muted)',
            fontWeight: 600,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Skip
        </button>
      </div>
    </form>
  )
}
```

- [ ] **Step 2: Verify TypeScript**

Run: `cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npx tsc --noEmit 2>&1`
Expected: no errors

- [ ] **Step 3: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add components/DesignQuestionnaire.tsx
git commit -m "feat(component): add DesignQuestionnaire matching Design_6 layout"
```

---

## Task 3: Wire `DesignQuestionnaire` into `ChatMessage`

**Files:**
- Modify: `components/ChatMessage.tsx`

- [ ] **Step 1: Add import**

Open `components/ChatMessage.tsx`. Find the existing imports at the top. After the `UsabilityQuestionnaire` import line, add:

```typescript
import DesignQuestionnaire from './DesignQuestionnaire'
import type { DesignQuestionnaireAnswers } from '../types/project'
```

- [ ] **Step 2: Handle `showDesignQuestionnaire` in the render**

In `ChatMessage.tsx`, find the block that handles `entry.showUsabilityQuestionnaire`:

```tsx
) : entry.showUsabilityQuestionnaire ? (
  <UsabilityQuestionnaire
    onSubmit={...}
    onSkip={...}
  />
```

After that block (still inside the same ternary chain), add:

```tsx
) : entry.showDesignQuestionnaire ? (
  <DesignQuestionnaire
    onSubmit={(answers: DesignQuestionnaireAnswers) =>
      onAction(`__designSubmit__:${JSON.stringify(answers)}`)
    }
    onSkip={() => onAction('Skip')}
  />
```

- [ ] **Step 3: Verify TypeScript**

Run: `cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npx tsc --noEmit 2>&1`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add components/ChatMessage.tsx
git commit -m "feat(ChatMessage): render DesignQuestionnaire for showDesignQuestionnaire entries"
```

---

## Task 4: Create `/api/generate-design` API route

**Files:**
- Create: `pages/api/generate-design.ts`

- [ ] **Step 1: Install `html-to-image`**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npm install --cache /tmp/npm-cache html-to-image
```

Expected: `added 1 package` (or similar), no errors.

- [ ] **Step 2: Create the API route**

Create `pages/api/generate-design.ts`:

```typescript
import type { NextApiRequest, NextApiResponse } from 'next'
import { getAIClient, stripCodeFences } from '../../lib/aiClient'
import type { DesignQuestionnaireAnswers } from '../../types/project'

export interface GenerateDesignRequest {
  answers: DesignQuestionnaireAnswers
  projectContext?: string
}

export interface GenerateDesignResponse {
  heading: string
  htmlContent: string
  content: string
}

interface DesignSection {
  title: string
  bullets: string[]
}

interface DesignModelResponse {
  heading: string
  area: string
  userGroup: string
  sections: DesignSection[]
}

const SYSTEM_PROMPT = `You are UXORA, an expert UX/UI designer helping teams create structured design specifications.
Return raw JSON only — no markdown code fences.
Use exactly this schema:
{
  "heading": "🎨 Design spec: <short area name>",
  "area": "<what is being designed>",
  "userGroup": "<who uses it>",
  "sections": [
    { "title": "Overview", "bullets": ["..."] },
    { "title": "Key Components", "bullets": ["..."] },
    { "title": "Layout & Arrangement", "bullets": ["..."] },
    { "title": "Interactions & Flows", "bullets": ["..."] },
    { "title": "Design Requirements", "bullets": ["..."] }
  ]
}
Each section should have 3-6 actionable, concrete bullets describing the design. Focus on structure, hierarchy, element placement, and interaction patterns — not implementation. Keep bullets short and visual.`

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

function buildDesignHtml(parsed: DesignModelResponse, answers: DesignQuestionnaireAnswers): string {
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  const styleGuideNote = answers.useStyleGuide === 'yes' ? ' · Adapted to style guide' : ''

  const sectionsHtml = parsed.sections.map(section => `
    <section class="ds-section">
      <h2>${escapeHtml(section.title.toUpperCase())}</h2>
      <ul>${section.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
    </section>`).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Design Spec — ${escapeHtml(parsed.area)}</title>
  <style>
    :root { color-scheme: dark; --bg: #0e0f1a; --surface: #16182a; --surface2: #1c1f35; --text: #e8eaf0; --muted: #aeb4c2; --accent: #6c63ff; --border: rgba(108,99,255,0.24); }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body { font-family: Inter, Arial, sans-serif; background: var(--bg); color: var(--text); padding: 40px 24px; }
    .page { max-width: 960px; margin: 0 auto; }
    .hero { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 28px; margin-bottom: 24px; }
    .hero h1 { margin: 0 0 8px; color: var(--accent); font-size: 1.8rem; }
    .hero .meta { color: var(--muted); font-size: 0.85rem; margin: 0; }
    .hero .area-badge { margin-top: 14px; display: inline-block; padding: 6px 16px; border-radius: 999px; background: rgba(108,99,255,0.15); border: 1px solid rgba(108,99,255,0.35); color: var(--accent); font-size: 0.82rem; font-weight: 700; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px; }
    .ds-section { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 20px; page-break-inside: avoid; }
    .ds-section h2 { margin: 0 0 10px; color: var(--accent); font-size: 0.82rem; letter-spacing: 0.12em; }
    .ds-section ul { margin: 0; padding-left: 18px; }
    .ds-section li { margin-bottom: 7px; font-size: 0.9rem; color: var(--text); line-height: 1.55; }
    footer { margin-top: 24px; color: var(--muted); font-size: 0.85rem; border-top: 1px solid var(--border); padding-top: 16px; }
    @media print { @page { margin: 0.5in; } body { padding: 0; } .page { max-width: none; } }
    @media (max-width: 700px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <main class="page">
    <header class="hero">
      <h1>Design Specification</h1>
      <p class="meta">Generated by UXORA · ${escapeHtml(date)}${styleGuideNote}</p>
      <div class="area-badge">${escapeHtml(parsed.area)}</div>
      ${parsed.userGroup ? `<div class="area-badge" style="margin-left:8px;">👤 ${escapeHtml(parsed.userGroup)}</div>` : ''}
    </header>
    <section class="grid">
      ${sectionsHtml}
    </section>
    <footer>Generated by UXORA — AI-powered design thinking coach.</footer>
  </main>
</body>
</html>`
}

function buildContent(parsed: DesignModelResponse): string {
  return parsed.sections
    .map(s => [`**${s.title}**`, ...s.bullets.map(b => `• ${b}`)].join('\n'))
    .join('\n\n')
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<GenerateDesignResponse | { error: string }>) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const { answers, projectContext } = req.body as GenerateDesignRequest

  if (!answers) {
    res.status(400).json({ error: 'answers are required' })
    return
  }

  const userPrompt = [
    projectContext ? `Project context:\n${projectContext}` : '',
    `Design questionnaire answers:`,
    answers.whatToDesign ? `• What to design: ${answers.whatToDesign}` : '',
    answers.whoUsesIt ? `• User group: ${answers.whoUsesIt}` : '',
    answers.problemsToSolve ? `• Problems to solve: ${answers.problemsToSolve}` : '',
    answers.tasksInArea ? `• Tasks in this area: ${answers.tasksInArea}` : '',
    answers.specificElements ? `• Specific elements needed: ${answers.specificElements}` : '',
    answers.arrangementPreferences ? `• Arrangement preferences: ${answers.arrangementPreferences}` : '',
    answers.designRequirements ? `• Design requirements: ${answers.designRequirements}` : '',
    answers.proposalForm ? `• Desired form: ${answers.proposalForm}` : '',
    answers.useStyleGuide === 'yes' ? `• Should follow product style guide: yes` : '',
  ].filter(Boolean).join('\n')

  let aiConfig
  try {
    aiConfig = getAIClient()
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI not configured'
    res.status(500).json({ error: message })
    return
  }

  try {
    const completion = await aiConfig.client.chat.completions.create({
      model: aiConfig.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
    })

    const raw = completion.choices[0]?.message?.content ?? ''
    const cleaned = stripCodeFences(raw)

    let parsed: DesignModelResponse
    try {
      parsed = JSON.parse(cleaned) as DesignModelResponse
    } catch {
      // Fallback: treat raw as content
      parsed = {
        heading: '🎨 Design specification',
        area: answers.whatToDesign || 'Design area',
        userGroup: answers.whoUsesIt || '',
        sections: [{ title: 'Design proposal', bullets: [cleaned.slice(0, 800)] }],
      }
    }

    res.status(200).json({
      heading: parsed.heading,
      htmlContent: buildDesignHtml(parsed, answers),
      content: buildContent(parsed),
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: `Something went wrong on the server. Technical detail: ${message}` })
  }
}
```

- [ ] **Step 3: Verify TypeScript**

Run: `cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npx tsc --noEmit 2>&1`
Expected: no errors

- [ ] **Step 4: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add pages/api/generate-design.ts package.json package-lock.json
git commit -m "feat(api): add generate-design route producing structured HTML spec"
```

---

## Task 5: Rework `design.tsx` — fix actions, add 3-way Generate branch, questionnaire handler, inline completion

**Files:**
- Modify: `pages/[projectId]/design.tsx` (the biggest change)

This task replaces large sections of the file. Read carefully — the changes are surgical to avoid breaking unrelated code.

### 5a — Fix "Continue" action in `DESIGN_STAGE_METHODS` and `getMethodContext`

- [ ] **Step 1: Remove "Continue" from design-stage method actions**

Find `getMethodContext` in `design.tsx`. The current `DESIGN_STAGE_METHODS` block returns:

```typescript
  if (DESIGN_STAGE_METHODS.includes(action)) {
    return {
      learnMoreActions: DESIGN_STAGE_METHODS.filter(item => item !== action),
      actions: ['Continue', 'Generate design', 'Generate ideas', 'Define features', 'Complete Design'],
    }
  }
  return {
    learnMoreActions: DESIGN_STAGE_METHODS.filter(item => item !== action),
    actions: ['Continue', 'Generate design', 'Generate ideas', 'Define features', 'Complete Design'],
  }
```

Replace both branches with:

```typescript
  if (DESIGN_STAGE_METHODS.includes(action)) {
    return {
      learnMoreActions: DESIGN_STAGE_METHODS.filter(item => item !== action),
      actions: ['Generate design', 'Create designs', 'Complete Design'],
    }
  }
  return {
    learnMoreActions: DESIGN_STAGE_METHODS.filter(item => item !== action),
    actions: ['Generate design', 'Create designs', 'Complete Design'],
  }
```

### 5b — Replace "Generate design" handler with 3-way branch

- [ ] **Step 2: Replace the single `Generate design` block**

Find and remove the existing `'Generate design'` handler block (lines ~563–585 in original):

```typescript
    if (action === 'Generate design') {
      await addEntry({
        role: 'assistant',
        heading: '🎨 Generate design',
        content: `Do you need help developing your idea? ...`,
        actions: [],
      })
      setPendingGenerateDesign(true)
      return
    }
```

Replace it with:

```typescript
    if (action === 'Generate design') {
      await addEntry({
        role: 'assistant',
        heading: '🎨 Generate design',
        content: `Do you need help developing your idea? No problem! Choose how you'd like to proceed:

**Generate concrete design** — answer a short questionnaire so I can create a tailored design specification for a specific area of your product, downloadable as PNG.

**Get design proposals** — I'll generate design ideas based on everything I already know about your product. No extra input needed.

**Get inspiration list** — I'll collect relevant design inspiration links from the internet based on your product concept.`,
        actions: ['Generate concrete design', 'Get design proposals', 'Get inspiration list'],
      })
      return
    }
```

### 5c — Add "Generate concrete design" handler

- [ ] **Step 3: Add the concrete design handler after the `Generate design` block**

After the block added in Step 2, add:

```typescript
    if (action === 'Generate concrete design') {
      await addEntry({
        role: 'assistant',
        heading: '📋 Generate concrete design',
        content: '',
        showDesignQuestionnaire: true,
      })
      return
    }
```

### 5d — Add `__designSubmit__` handler

- [ ] **Step 4: Add the questionnaire submit handler**

At the top of `handleAction`, after the existing `__conceptSubmit__` handler block (around line ~490), add:

```typescript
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
        const data = await res.json() as { heading: string; htmlContent: string; content: string }
        await addEntry({
          role: 'assistant',
          heading: data.heading,
          content: data.content,
          researchContent: data.htmlContent,
          researchLabel: `DesignSpec-${(answers.whatToDesign || 'design').replace(/\s+/g, '-').slice(0, 30)}.pdf`,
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
```

Also add the import at the top of `design.tsx`. Find the existing imports and add:

```typescript
import type { DesignQuestionnaireAnswers } from '../../types/project'
```

### 5e — Update "Get design proposals" handler

- [ ] **Step 5: Update the `Get design proposals` handler**

Find the existing `'Get design proposals'` block and replace it:

```typescript
    if (action === 'Get design proposals') {
      await addEntry({ role: 'user', content: action })
      setThinking(true)
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [
              ...entries.slice(-8).map(e => ({ role: e.role as 'user' | 'assistant', content: e.heading ? `${e.heading}\n${e.content}` : e.content })),
              { role: 'user', content: 'Based on all the project information and research collected so far, generate 3–5 concrete design proposals for key screens or areas of this product. For each proposal describe: what screen/area it covers, the key UI elements, layout structure, and interaction pattern. Be specific and actionable.' },
            ],
            phase: 'design',
            phaseLabel: 'Design',
            projectContext,
          }),
        })
        if (!res.ok) {
          const msg = await readApiError(res)
          await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Generate concrete design', 'Get inspiration list', 'Complete Design'] })
          return
        }
        const data = await res.json() as { heading: string; content: string; actions: string[] }
        await addEntry({
          role: 'assistant',
          heading: data.heading || '🖼️ Design proposals',
          content: data.content,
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
```

### 5f — Update "Get inspiration list" handler

- [ ] **Step 6: Update the `Generate inspiration list` / `Get inspiration list` handler**

Find the existing `'Generate inspiration list'` block. Replace it and add `'Get inspiration list'` as well:

```typescript
    if (action === 'Generate inspiration list' || action === 'Get inspiration list') {
      await addEntry({ role: 'user', content: 'Get inspiration list' })
      setThinking(true)
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [
              ...entries.slice(-8).map(e => ({ role: e.role as 'user' | 'assistant', content: e.heading ? `${e.heading}\n${e.content}` : e.content })),
              { role: 'user', content: 'Based on this product concept, generate a curated list of 6–8 design inspiration sources. For each source, provide a real website name, a plausible URL (format: https://example.com/path), and one sentence explaining why it is relevant to this product. Focus on direct product comparisons, design systems, and relevant UI pattern libraries.' },
            ],
            phase: 'design',
            phaseLabel: 'Design',
            projectContext,
          }),
        })
        if (!res.ok) {
          const msg = await readApiError(res)
          await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: ['Generate concrete design', 'Get design proposals', 'Complete Design'] })
          return
        }
        const data = await res.json() as { heading: string; content: string; actions: string[] }
        await addEntry({
          role: 'assistant',
          heading: data.heading || '🔗 Design inspiration',
          content: data.content,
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
```

### 5g — Remove `pendingGenerateDesign` state and its handler

- [ ] **Step 7: Remove `pendingGenerateDesign`**

Find and remove:
1. The state declaration: `const [pendingGenerateDesign, setPendingGenerateDesign] = useState(false)`
2. The handler block: `if (pendingGenerateDesign) { setPendingGenerateDesign(false); ... }`
3. All `setPendingGenerateDesign(...)` calls

### 5h — Convert phase completion to inline summary

- [ ] **Step 8: Add `completionPosted` ref**

Near the top of the component (after `const initialized = useRef(false)`), add:

```typescript
  const completionPosted = useRef(false)
```

- [ ] **Step 9: Replace `'Complete Design'` handler**

Find:
```typescript
    if (action === 'Complete Design') {
      setView('summary')
      completePhase().catch(console.error)
      return
    }
```

Replace with:

```typescript
    if (action === 'Complete Design') {
      if (completionPosted.current) return
      completionPosted.current = true

      const artifacts = entries.filter(e => e.researchContent && e.researchLabel)
      const artifactList = artifacts.length > 0
        ? artifacts.map(e => `• ${e.researchLabel}`).join('\n')
        : '• No downloadable files generated'

      const outcomes = entries.filter(e => e.isOutcome && !e.researchContent)
      const outcomeList = outcomes.length > 0
        ? outcomes.slice(-3).map(e => `• ${e.heading ?? 'Design output'}`).join('\n')
        : ''

      const nextPhaseIdx = project?.phases.findIndex(p => p.id === 'design') ?? -1
      const nextPhase = project?.phases.slice(nextPhaseIdx + 1).find(p => p.status !== 'done')
      const nextLabel = nextPhase?.label ?? 'Testing'
      const nextId = nextPhase?.id ?? 'testing'

      await addEntry({
        role: 'assistant',
        heading: '✅ Design — complete',
        content: `Great work! You have completed the Design phase. Here is a summary of what you created:

**Files created in this phase:**
${artifactList}
${outcomeList ? `\n**Key outputs:**\n${outcomeList}` : ''}

💡 Tip: Upload results or documents here to access insights at a later stage.

Are you ready for the next phase?`,
        isOutcome: true,
        actions: [`Start ${nextLabel} Phase`],
      })

      void completePhase(nextId)
      return
    }
```

### 5i — Add "Start X Phase" handler

- [ ] **Step 10: Add regex-based phase navigation**

After the `Complete Design` block, add:

```typescript
    if (/^Start .+ Phase$/.test(action)) {
      const label = action.replace(/^Start /, '').replace(/ Phase$/, '')
      const targetPhase = project?.phases.find(p => p.label.toLowerCase() === label.toLowerCase())
      if (targetPhase) {
        window.location.href = `/${projectId}/${targetPhase.id}`
      }
      return
    }
```

### 5j — Remove the separate `view === 'summary'` render branch

- [ ] **Step 11: Remove `useState<'chat' | 'summary'>` and the entire summary render block**

1. Find and remove: `const [view, setView] = useState<'chat' | 'summary'>('chat')`
2. Find and remove: `const summaryArtifacts = useMemo(() => { ... }, [entries])`
3. Find and remove: `const summaryInsights = useMemo(() => { ... }, [entries])`
4. Find and remove: `const [pendingAction, setPendingAction] = useState<PendingAction>(null)` (no longer used)
5. Find and remove: `type PendingAction = 'design-follow-up' | null`
6. Remove the entire `if (view === 'summary') { return ( ... ) }` render block (lines ~633–746 in original)
7. Remove `setView('summary')` in the `useEffect` and `action === '__repeat__'` handlers
8. Remove the `iframePrint` function and any calls to it
9. Remove `stripMarkdown` import

- [ ] **Step 12: Clean up `useEffect` — remove `setView('summary')` call**

In the `useEffect`, find:

```typescript
    if (phase?.status === 'done') {
      setView('summary')
      return
    }
```

Remove those 3 lines entirely.

- [ ] **Step 13: Remove `__repeat__` / `Repeat` handler**

Find and remove:

```typescript
    if (action === '__repeat__' || action === 'Repeat') {
      setView('chat')
      return
    }
```

- [ ] **Step 14: Remove `pendingAction` handler block**

Find and remove the block:

```typescript
    if (pendingAction && !METHOD_DETAILS[action] && ...) {
      setPendingAction(null)
      ...
    }
```

And remove: `setPendingAction('design-follow-up')` in the `__conceptSubmit__` handler.

- [ ] **Step 15: Verify TypeScript**

Run: `cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npx tsc --noEmit 2>&1`
Expected: no errors. Fix any remaining `stripMarkdown`, `iframePrint`, or `setView` references.

- [ ] **Step 16: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add pages/[projectId]/design.tsx
git commit -m "feat(design): 3-way generate branch, Design_6 questionnaire, inline completion summary, remove Continue action"
```

---

## Task 6: Add PNG download to design spec outputs

The `html-to-image` library (installed in Task 4) is used here to capture the rendered design spec card as a downloadable PNG.

**Files:**
- Modify: `components/ChatMessage.tsx`
- Modify: `types/project.ts`

- [ ] **Step 1: Add `isDesignSpec` flag to `ChatEntry`**

In `types/project.ts`, inside `ChatEntry`, add after `showDesignQuestionnaire`:

```typescript
  /** When true, renders a "Download as PNG" button using html-to-image */
  isDesignSpec?: boolean
```

- [ ] **Step 2: Add PNG download button to `ChatMessage`**

In `components/ChatMessage.tsx`, add import at top:

```typescript
import { toPng } from 'html-to-image'
```

Inside the ChatMessage component, add a ref and download handler. Find where the component renders (near `return (`). Before the return, add:

```typescript
  const specCardRef = React.useRef<HTMLDivElement>(null)

  async function downloadSpecAsPng() {
    const el = specCardRef.current
    if (!el) return
    try {
      const dataUrl = await toPng(el, { cacheBust: true, backgroundColor: '#0e0f1a' })
      const link = document.createElement('a')
      link.download = (entry.researchLabel ?? 'design-spec').replace(/\.pdf$/i, '.png')
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('PNG export failed', err)
    }
  }
```

Then, find where `researchContent` is rendered (the existing PDF download button area). After that button add — but ONLY when `entry.isDesignSpec`:

```tsx
{entry.isDesignSpec && (
  <div ref={specCardRef} style={{ marginTop: 12 }}>
    {/* Rendered spec content (already shown as text in entry.content above) */}
    <button
      onClick={downloadSpecAsPng}
      style={{
        marginTop: 10,
        padding: '9px 18px',
        borderRadius: 10,
        border: '1.5px solid rgba(108,99,255,0.4)',
        background: 'rgba(108,99,255,0.12)',
        color: 'var(--color-accent)',
        fontWeight: 700,
        fontSize: 13,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 7,
      }}
    >
      🖼️ Download as PNG
    </button>
  </div>
)}
```

- [ ] **Step 3: Set `isDesignSpec: true` in design.tsx `__designSubmit__` handler**

In the `__designSubmit__` handler added in Task 5d, add `isDesignSpec: true` to the `addEntry` call:

```typescript
        await addEntry({
          role: 'assistant',
          heading: data.heading,
          content: data.content,
          researchContent: data.htmlContent,
          researchLabel: `DesignSpec-${(answers.whatToDesign || 'design').replace(/\s+/g, '-').slice(0, 30)}.pdf`,
          isDesignSpec: true,       // ← add this
          isOutcome: true,
          actions: ['Get design proposals', 'Get inspiration list', 'Complete Design'],
        })
```

- [ ] **Step 4: Verify TypeScript**

Run: `cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npx tsc --noEmit 2>&1`
Expected: no errors

- [ ] **Step 5: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add types/project.ts components/ChatMessage.tsx pages/[projectId]/design.tsx
git commit -m "feat(design): add PNG download button for design spec output using html-to-image"
```

---



## Task 7: End-to-end verification

- [ ] **Step 1: Run all tests**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA" && npm test -- --passWithNoTests 2>&1 | tail -15
```

Expected: no new failures vs baseline (4 pre-existing API test failures are OK).

- [ ] **Step 2: Verify dev server is running**

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/
```

Expected: `200`

- [ ] **Step 3: Manual smoke test checklist**

Open http://localhost:3000, navigate to an existing project, go to Design phase, and verify:

1. ✅ Click "Scribbles" → Learn More row shows other design stage methods (Wireframes, Mock ups); Continue row shows `Generate design`, `Create designs`, `Complete Design` — **no "Continue" button**
2. ✅ Click "Generate design" → see 3 options: `Generate concrete design`, `Get design proposals`, `Get inspiration list`
3. ✅ Click "Generate concrete design" → DesignQuestionnaire appears with 9 fields and Skip buttons
4. ✅ Fill 2–3 fields, click "Generate design" in form → thinking spinner → design spec appears; has `Generate concrete design` and `Get inspiration list` in continue actions
5. ✅ Click "Get design proposals" → AI response with `Generate concrete design`, `Get inspiration list`, `Complete Design` as actions
6. ✅ Click "Get inspiration list" → AI response with `Generate concrete design`, `Get design proposals`, `Complete Design` as actions
7. ✅ Click "Complete Design" → inline summary chat message appears; "Start Testing Phase" button visible
8. ✅ Click "Start Testing Phase" → navigates to testing page

- [ ] **Step 4: Final commit**

```bash
cd "/Users/vw4absz/Documents/I&I 🪄/UXORA"
git add -A
git commit -m "feat(design): complete design phase rework with generate-design flow and inline completion

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
