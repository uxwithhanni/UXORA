# Phase Summary — Dynamic Key Findings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show dynamically determined key findings (insight cards) in every phase summary, so users see which important results they produced before moving on.

**Architecture:** A shared `stripMarkdown` utility strips formatting for excerpt display. Each phase file gains a `summaryInsights` memo that collects `isOutcome: true` entries without a PDF (`researchContent`). The summary view renders insight cards above the existing PDF artifacts list. `testing.tsx` gets a full summary view (currently has none).

**Tech Stack:** React (useMemo), TypeScript, Tailwind/inline styles matching existing design tokens. No new dependencies.

---

## File Map

| File | Change |
|---|---|
| `lib/stripMarkdown.ts` | **Create** — shared `stripMarkdown(text)` utility |
| `pages/[projectId]/understand.tsx` | **Modify** — add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/define.tsx` | **Modify** — add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/ideation.tsx` | **Modify** — add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/design.tsx` | **Modify** — add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/testing.tsx` | **Modify** — add `useState`, `useMemo`, summary view + insights |

---

## Task 1: Create `stripMarkdown` utility

**Files:**
- Create: `lib/stripMarkdown.ts`

- [ ] **Step 1: Create the file**

```ts
// lib/stripMarkdown.ts
export function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s*/g, '')
    .replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1')
    .replace(/`[^`]+`/g, '')
    .replace(/^[>\-•]\s+/gm, '')
    .replace(/\n{2,}/g, ' ')
    .replace(/\n/g, ' ')
    .trim()
}
```

- [ ] **Step 2: Verify the file compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors related to `stripMarkdown.ts`

- [ ] **Step 3: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add lib/stripMarkdown.ts && git commit -m "feat: add stripMarkdown utility"
```

---

## Task 2: Add `summaryInsights` to `understand.tsx`

**Files:**
- Modify: `pages/[projectId]/understand.tsx`

- [ ] **Step 1: Add import at top of file**

Find the existing imports block (around line 1–5) and add:
```ts
import { stripMarkdown } from '../../lib/stripMarkdown'
```

- [ ] **Step 2: Add `summaryInsights` memo after the existing `summaryArtifacts` memo**

Find the block that ends with `return arts` and `}, [entries])` (the summaryArtifacts memo). Insert immediately after:

```ts
  const summaryInsights = React.useMemo(() =>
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

- [ ] **Step 3: Add Key findings block in the summary view**

In the `if (view === 'summary')` return block, find the text:
```tsx
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#a0a6bc' }}>
            Excellent work! You've researched your users and their context in depth. You now have a solid foundation for understanding who you are designing for — their needs, problems, and behaviours.
          </p>
```
After that closing `</p>` tag and before the `{summaryArtifacts.length > 0 && (` block, insert:

```tsx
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
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors

- [ ] **Step 5: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/understand.tsx && git commit -m "feat: show key findings in Understand phase summary"
```

---

## Task 3: Add `summaryInsights` to `define.tsx`

**Files:**
- Modify: `pages/[projectId]/define.tsx`

- [ ] **Step 1: Add import**

Add at top with existing imports:
```ts
import { stripMarkdown } from '../../lib/stripMarkdown'
```

- [ ] **Step 2: Add `summaryInsights` memo after `summaryArtifacts` memo**

Find the end of the `summaryArtifacts` useMemo (the `}, [entries])` closing for that memo). Insert:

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

- [ ] **Step 3: Add Key findings block in the summary view**

In the `if (view === 'summary')` return block, find:
```tsx
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#a0a6bc' }}>
            Are you ready for the next phase?
          </p>
```
After that `</p>` and before `{summaryArtifacts.length > 0 && (`, insert:

```tsx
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
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors

- [ ] **Step 5: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/define.tsx && git commit -m "feat: show key findings in Define phase summary"
```

---

## Task 4: Add `summaryInsights` to `ideation.tsx`

**Files:**
- Modify: `pages/[projectId]/ideation.tsx`

- [ ] **Step 1: Add import**

```ts
import { stripMarkdown } from '../../lib/stripMarkdown'
```

- [ ] **Step 2: Add `summaryInsights` memo after `summaryArtifacts` memo**

Find the `summaryArtifacts` useMemo closing `}, [entries])`. Insert after:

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

- [ ] **Step 3: Add Key findings block in the summary view**

In the `if (view === 'summary')` return block, find:
```tsx
          <div className="mb-6">
            <PhaseContent content={IDEATION_SUMMARY.content} />
          </div>
```
After that `</div>` and before `{summaryArtifacts.length > 0 && (`, insert:

```tsx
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
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors

- [ ] **Step 5: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/ideation.tsx && git commit -m "feat: show key findings in Ideation phase summary"
```

---

## Task 5: Add `summaryInsights` to `design.tsx`

**Files:**
- Modify: `pages/[projectId]/design.tsx`

- [ ] **Step 1: Add import**

```ts
import { stripMarkdown } from '../../lib/stripMarkdown'
```

- [ ] **Step 2: Add `summaryInsights` memo after `summaryArtifacts` memo**

Find the `summaryArtifacts` useMemo closing `}, [entries])`. Insert after:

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

- [ ] **Step 3: Add Key findings block in the summary view**

In the `if (view === 'summary')` return, find:
```tsx
          <p className="text-sm leading-relaxed mb-6" style={{ color: '#a0a6bc' }}>
            Are you ready for the next phase?
          </p>
```
After that `</p>` and before `{summaryArtifacts.length > 0 && (`, insert:

```tsx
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
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors

- [ ] **Step 5: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/design.tsx && git commit -m "feat: show key findings in Design phase summary"
```

---

## Task 6: Add summary view + insights to `testing.tsx`

`testing.tsx` currently has no summary view at all — it renders a chat message "Testing Phase Complete ✓" inline then the user clicks "Complete Development Process". This task adds a proper summary view matching the pattern from other phases.

**Files:**
- Modify: `pages/[projectId]/testing.tsx`

- [ ] **Step 1: Replace the full file with the updated version**

```tsx
import React, { useEffect, useMemo, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'
import { stripMarkdown } from '../../lib/stripMarkdown'

export default function TestingPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('testing')
  const [view, setView] = useState<'chat' | 'summary'>('chat')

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

  async function handleAction(action: string) {
    if (action === '__repeat__' || action === 'Repeat') {
      setView('chat')
      return
    }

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
        isOutcome: true,
        content: `**Evaluation approach:**\n\n1. **Compile findings** — Collect all notes and highlight recurring issues\n2. **Severity rating** — Rate each issue: Critical (blocks use) / Serious (causes significant struggle) / Minor (causes minor annoyance)\n3. **Affinity mapping** — Cluster findings by theme\n4. **Prioritise fixes** — Address critical and serious issues before the next iteration\n\nTip: Upload your test notes or recordings summary and UXORA will help you identify the most important patterns.`,
        actions: ['Complete Phase'],
      })
    } else if (action === 'Complete Development Process' || action === 'Complete Phase') {
      setView('summary')
      completePhase().catch(console.error)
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
    <PhaseLayout phaseId="testing" phaseLabel="Testing" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors

- [ ] **Step 3: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/testing.tsx && git commit -m "feat: add summary view with key findings to Testing phase"
```

---

## Task 7: Also add AI integration to `ideation.tsx` (from spec `2026-05-26-ideation-ai-integration-design.md`)

This is the companion task from the Ideation AI spec approved earlier in the session.

**Files:**
- Modify: `pages/[projectId]/ideation.tsx`

- [ ] **Step 1: Add missing imports at top of file**

Add alongside existing imports:
```ts
import { readApiError } from '../../lib/apiError'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'
```

- [ ] **Step 2: Add `projectContext` memo inside the component, before `handleAction`**

Find the existing `const summaryInsights = useMemo(...)` block added in Task 4. Add after it:

```ts
  const projectContext = useMemo(() => [
    project?.name ? `Project: ${project.name}` : '',
    project?.researchResults?.research ? `Research findings: ${project.researchResults.research.slice(0, 400)}` : '',
    project?.researchResults?.competitors ? `Competitor analysis: ${project.researchResults.competitors.slice(0, 400)}` : '',
    ...entries.slice(-8).map(e => `${e.role === 'user' ? 'User' : 'Assistant'}: ${e.heading ? `${e.heading}\n` : ''}${e.content}`),
  ].filter(Boolean).join('\n\n'), [entries, project])
```

- [ ] **Step 3: Add `askAI` function before `handleAction`**

```ts
  const DEFAULT_IDEATION_ACTIONS = ['Plan ideation workshop', 'Generate ideas', 'Cluster and evaluate ideas', 'Complete Ideation']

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
        body: JSON.stringify({ messages: history, phase: 'ideation', phaseLabel: 'Ideation', projectContext }),
      })
      if (!res.ok) {
        const msg = await readApiError(res)
        await addEntry({ role: 'assistant', heading: '⚠️ AI error', content: msg, actions: DEFAULT_IDEATION_ACTIONS })
        return
      }
      const data: ChatResponse = await res.json()
      await addEntry({
        role: 'assistant',
        heading: data.heading,
        content: data.content,
        actions: data.actions?.length ? data.actions : DEFAULT_IDEATION_ACTIONS,
        isOutcome: true,
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      await addEntry({ role: 'assistant', heading: '⚠️ Connection error', content: `Could not reach the AI service.\n\nTechnical detail: ${msg}`, actions: DEFAULT_IDEATION_ACTIONS })
    } finally {
      setThinking(false)
    }
  }
```

- [ ] **Step 4: Replace fallback in `handleAction`**

Find these lines near the end of `handleAction`:
```ts
    const response = getIdeationResponse(action) ?? getGenericResponse(files)
    if (response) {
      setThinking(true)
      try {
        await addEntry(response)
      } finally {
        setThinking(false)
      }
    }
```
Replace with:
```ts
    const response = getIdeationResponse(action)
    if (response) {
      setThinking(true)
      try {
        await addEntry(response)
      } finally {
        setThinking(false)
      }
    } else {
      await askAI(content)
    }
```

- [ ] **Step 5: Verify TypeScript compiles**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors

- [ ] **Step 6: Commit**

```bash
cd /Users/vw4absz/Documents/I\&I/UXORA && git add pages/\[projectId\]/ideation.tsx && git commit -m "feat: add AI integration to Ideation phase freetext input"
```
