# AI Research & Competitor Analysis — Understand Phase Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static "manual guide" fallback in the Understand phase Research and Competitor Analysis flows with live AI-generated reports that are persisted to the project and automatically injected as context into all future phase AI calls.

**Architecture:** `researchResults` is stored as a new optional field on the `Project` object in localforage (browser storage — there is no server-side database). The frontend reads this data and passes it as part of the `projectContext` string when calling any API handler. The `usePhase` hook gets a new `updateEntry` method so the loading spinner entry can be replaced in-place when the AI result arrives.

**Tech Stack:** Next.js 16, TypeScript, Tailwind CSS 4, localforage, opencode AI (via `lib/aiClient.ts`), existing iframe + `window.print()` PDF pattern

---

## File Map

| File | Change |
|---|---|
| `types/project.ts` | Add `researchResults` to `Project`, add `loadingSpinner` + `reportType` to `ChatEntry` |
| `lib/usePhase.ts` | Add `updateEntry` callback (replace entry in state + storage by ID) |
| `components/ChatMessage.tsx` | Render loading spinner; render "Download as PDF" button when `reportType` present |
| `pages/[projectId]/understand.tsx` | Replace static Research + Competitor Analysis flows with AI flows |
| `pages/[projectId]/define.tsx` | Include `researchResults` in `projectContext` memo |

---

## Task 1: Data Model — types and storage

**Files:**
- Modify: `types/project.ts`

- [ ] **Step 1: Add `researchResults` to the `Project` interface**

Open `types/project.ts`. The `Project` interface currently ends with:
```ts
export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'active' | 'complete'
  questionnaire: Questionnaire
  phases: Phase[]
  currentPhase?: PhaseId
}
```

Replace it with:
```ts
export interface ResearchResults {
  research?: string       // Full markdown research report text
  competitors?: string    // Full markdown competitor analysis report text
  researchHtml?: string   // Printable HTML for research PDF
  competitorsHtml?: string // Printable HTML for competitor analysis PDF
  updatedAt?: string      // ISO 8601 timestamp
}

export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'active' | 'complete'
  questionnaire: Questionnaire
  phases: Phase[]
  currentPhase?: PhaseId
  researchResults?: ResearchResults
}
```

- [ ] **Step 2: Add `loadingSpinner` and `reportType` to `ChatEntry`**

In the same file, find the `ChatEntry` interface and add two new optional fields after the `notice` field:

```ts
/** Shows an animated loading spinner while AI is generating */
loadingSpinner?: boolean
/** When set, renders a Download as PDF button after the message content */
reportType?: 'research' | 'competitors'
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npx tsc --noEmit 2>&1 | head -20
```
Expected: no errors related to the new fields (there may be pre-existing errors — that's ok, just confirm no new ones).

- [ ] **Step 4: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add types/project.ts
git commit -m "feat: add researchResults to Project type, loadingSpinner+reportType to ChatEntry"
```

---

## Task 2: Add `updateEntry` to `usePhase`

**Files:**
- Modify: `lib/usePhase.ts`

This new method replaces an existing entry in both React state and localforage by matching on entry ID. It is used to swap the loading spinner entry with the AI result.

- [ ] **Step 1: Add `updateEntry` callback to `usePhase.ts`**

In `lib/usePhase.ts`, after the `addEntry` callback (around line 25), add:

```ts
const updateEntry = useCallback(async (id: string, patch: Partial<Omit<ChatEntry, 'id' | 'createdAt'>>) => {
  if (!projectId) return
  const key = `chat:${projectId}:${phaseId}`
  const existing: ChatEntry[] = (await localforage.getItem<ChatEntry[]>(key)) || []
  const idx = existing.findIndex(e => e.id === id)
  if (idx < 0) return
  const updated = { ...existing[idx], ...patch }
  existing[idx] = updated
  await localforage.setItem(key, existing)
  setEntries(prev => prev.map(e => e.id === id ? updated : e))
}, [projectId, phaseId])
```

Also add the `localforage` import if it is not already present. Check the top of the file — if it only imports from `./storage`, add:
```ts
import localforage from 'localforage'
```

- [ ] **Step 2: Add `updateEntry` to the return value**

The return statement at the bottom of `usePhase` currently returns:
```ts
return { project, entries, loading, addEntry, replaceEntries, resetEntries, completePhase, appendPhases, projectId }
```

Update to:
```ts
return { project, entries, loading, addEntry, updateEntry, replaceEntries, resetEntries, completePhase, appendPhases, projectId }
```

- [ ] **Step 3: Verify TypeScript compiles**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npx tsc --noEmit 2>&1 | head -20
```
Expected: no new errors.

- [ ] **Step 4: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add lib/usePhase.ts
git commit -m "feat: add updateEntry to usePhase hook"
```

---

## Task 3: ChatMessage — loading spinner and PDF download button

**Files:**
- Modify: `components/ChatMessage.tsx`

- [ ] **Step 1: Locate the ChatMessage component's assistant bubble rendering**

Open `components/ChatMessage.tsx`. Find where `entry.role === 'assistant'` content is rendered. Look for a block that renders `entry.heading` and `entry.content`.

- [ ] **Step 2: Add loading spinner rendering**

At the top of the assistant message content area — before heading/content are rendered — add a check for `entry.loadingSpinner`. When true, render an animated three-dot spinner instead of normal content:

```tsx
{entry.loadingSpinner ? (
  <div className="flex items-center gap-1.5 py-2">
    {[0, 1, 2].map(i => (
      <span
        key={i}
        className="block w-2 h-2 rounded-full bg-indigo-400 opacity-70"
        style={{
          animation: 'bounce 1.2s ease-in-out infinite',
          animationDelay: `${i * 0.2}s`,
        }}
      />
    ))}
    <style>{`
      @keyframes bounce {
        0%, 80%, 100% { transform: translateY(0); }
        40% { transform: translateY(-6px); }
      }
    `}</style>
  </div>
) : (
  <>
    {/* existing heading + content rendering here */}
  </>
)}
```

Wrap the existing heading/content rendering in the `<>...</>` block above (do not duplicate it — just wrap it).

- [ ] **Step 3: Add "Download as PDF" button after message content**

After the content/actions rendering (still inside the assistant message area), add:

```tsx
{entry.reportType && entry.researchContent && (
  <div className="mt-4 pt-3 border-t border-indigo-500/20">
    <button
      onClick={() => onDownloadReport?.(entry)}
      className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
      style={{
        background: 'rgba(108, 99, 255, 0.15)',
        border: '1px solid rgba(108, 99, 255, 0.35)',
        color: '#a5b4fc',
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      Download as PDF
    </button>
  </div>
)}
```

- [ ] **Step 4: Add `onDownloadReport` to ChatMessage props**

Find the props type/interface of `ChatMessage`. Add the optional prop:
```ts
onDownloadReport?: (entry: ChatEntry) => void
```

- [ ] **Step 5: Verify no TypeScript errors**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Step 6: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add components/ChatMessage.tsx
git commit -m "feat: add loading spinner and PDF download button to ChatMessage"
```

---

## Task 4: Research Flow — Understand phase

**Files:**
- Modify: `pages/[projectId]/understand.tsx`

This task replaces the static "Start Research" handler with a live AI flow. The flow:
1. Check if a research report already exists → show re-run confirmation
2. Build context from project name + questionnaire answers
3. Check if context is sufficient (product name + summary/description non-empty)
4. If not sufficient → ask for more info in chat, store pending state
5. If sufficient → add loading entry → call `/api/research` → update entry with report → save to project

- [ ] **Step 1: Add imports and state**

At the top of `understand.tsx`, ensure these imports exist (add any that are missing):
```ts
import { getQuestionnaire, saveProject } from '../../lib/storage'
```

Add `updateEntry` to the destructured `usePhase` return:
```ts
const { project, entries, loading, addEntry, updateEntry, replaceEntries, completePhase, projectId } = usePhase('understand')
```

Add a new state variable at the top of the component (after existing `useState` calls):
```ts
const [pendingResearch, setPendingResearch] = useState<'research' | 'competitors' | null>(null)
```

- [ ] **Step 2: Add `buildProjectContext` helper inside the component file (above the component)**

Add this function near the top of the file (before the component function, after imports):

```ts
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

function isContextSufficient(
  projectName: string,
  answers: Record<string, string | string[]> | null,
): { sufficient: boolean; missingFields: string[] } {
  const missing: string[] = []
  if (!projectName || projectName.trim().length < 3) missing.push('product name')
  const summary = typeof answers?.['summary'] === 'string' ? (answers['summary'] as string).trim() : ''
  const problems = typeof answers?.['problems'] === 'string' ? (answers['problems'] as string).trim() : ''
  if (summary.length < 20 && problems.length < 20) missing.push('product description or problem statement')
  return { sufficient: missing.length === 0, missingFields: missing }
}
```

- [ ] **Step 3: Replace the `'Start Research'` handler**

Find the block:
```ts
} else if (action === 'Start Research') {
  await addEntry({
    role: 'assistant',
    heading: '🔬 Research',
    ...
  })
  await addEntry({
    role: 'assistant',
    heading: '📋 How to do your research',
    ...
  })
```

Replace the entire block (both `addEntry` calls) with:

```ts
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
```

- [ ] **Step 4: Add the `runResearch` function**

Add this function inside the component, before `handleAction`:

```ts
async function runResearch() {
  const answers = projectId ? await getQuestionnaire(projectId) : null
  const projectName = project?.name ?? ''
  const { sufficient, missingFields } = isContextSufficient(projectName, answers)

  if (!sufficient) {
    await addEntry({
      role: 'assistant',
      heading: '🔬 Research',
      content: `Before I start the research, I need a bit more information. Could you tell me more about your **${missingFields.join(' and ')}**? Just type it below and I'll get started.`,
      actions: [],
    })
    setPendingResearch('research')
    return
  }

  const context = buildProjectContext(projectName, answers, project?.researchResults)
  const spinnerEntry = await addEntry({ role: 'assistant', loadingSpinner: true, content: '' })
  if (!spinnerEntry) return

  try {
    const res = await fetch('/api/research', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInput: projectName, projectContext: context }),
    })
    if (!res.ok) {
      const text = await res.text()
      await updateEntry(spinnerEntry.id, {
        loadingSpinner: false,
        heading: '⚠️ Research failed',
        content: `The research could not be completed. Please try again.\n\nDetail: ${text}`,
        actions: ['Run new research', 'Competitor Analysis', 'Complete User Context'],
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
      content: `Could not connect to the AI service.\n\nDetail: ${msg}`,
      actions: ['Run new research', 'Competitor Analysis', 'Complete User Context'],
    })
  }
}
```

- [ ] **Step 5: Handle pending research context (user replied with more info)**

In `handleAction`, at the very top of the function — before the chain of `if/else if` blocks — add:

```ts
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
          content: `The research could not be completed.\n\nDetail: ${text}`,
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
        content: `Could not connect to the AI service.\n\nDetail: ${msg}`,
        actions: ['Run new research', 'Complete User Context'],
      })
    }
    return
  }
}
```

- [ ] **Step 6: Pass `onDownloadReport` to ChatMessage**

Find in the JSX where `ChatMessage` is rendered — it looks like:
```tsx
<ChatMessage key={e.id} entry={e} onAction={handleAction} />
```

Update to:
```tsx
<ChatMessage key={e.id} entry={e} onAction={handleAction} onDownloadReport={handleDownloadReport} />
```

Add the `handleDownloadReport` function inside the component (can be placed near the `handleAction` function):

```ts
function handleDownloadReport(entry: ChatEntry) {
  if (!entry.researchContent) return
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:0;'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument || iframe.contentWindow?.document
  if (!doc) { document.body.removeChild(iframe); return }
  doc.open()
  doc.write(entry.researchContent)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow?.print()
    setTimeout(() => document.body.removeChild(iframe), 1000)
  }, 400)
}
```

- [ ] **Step 7: Verify TypeScript compiles**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npx tsc --noEmit 2>&1 | head -30
```

- [ ] **Step 8: Test in browser**
- Open the app and navigate to the Understand phase
- Click "Start Research"
- Verify: loading spinner appears, then AI report replaces it
- Verify: "Download as PDF" button appears at the bottom
- Verify: project is saved (refresh page, re-click "Start Research", see confirmation dialog)

- [ ] **Step 9: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add "pages/[projectId]/understand.tsx"
git commit -m "feat: replace static Research flow with AI-generated report in Understand phase"
```

---

## Task 5: Competitor Analysis Flow — Understand phase

**Files:**
- Modify: `pages/[projectId]/understand.tsx`

The competitor analysis flow has two steps: (1) find competitors, (2) run full analysis. Both already use the existing `competitorLinks` + `competitorLinksIntro` ChatEntry fields for step 1, and `researchContent` for step 2. This task wires up the actual API calls.

- [ ] **Step 1: Add `competitors` to `pendingResearch` state**

The state added in Task 4 (`pendingResearch`) already supports `'competitors'`. No change needed.

- [ ] **Step 2: Replace the `'Competitor Analysis'` handler**

Find the block:
```ts
} else if (action === 'Competitor Analysis') {
  await addEntry({
    role: 'assistant',
    heading: '🔭 Competitor Analysis',
    content: `Let's go! 🏁
...
    notice: {
      type: 'warning',
      message: 'The automated competitor analysis feature requires an AI connection that is not yet set up.',
    },
    ...
  })
  await addEntry({
    role: 'assistant',
    heading: '📋 How to do your competitor analysis',
    ...
  })
```

Replace the entire block with:

```ts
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
```

- [ ] **Step 3: Add the `runCompetitorAnalysis` function**

Add this function inside the component alongside `runResearch`:

```ts
async function runCompetitorAnalysis() {
  const answers = projectId ? await getQuestionnaire(projectId) : null
  const projectName = project?.name ?? ''
  const { sufficient, missingFields } = isContextSufficient(projectName, answers)

  if (!sufficient) {
    await addEntry({
      role: 'assistant',
      heading: '🔭 Competitor Analysis',
      content: `Before I search for competitors, I need a bit more context. Could you describe your **${missingFields.join(' and ')}**? Type it below and I'll get started.`,
      actions: [],
    })
    setPendingResearch('competitors')
    return
  }

  const context = buildProjectContext(projectName, answers, project?.researchResults)
  const spinnerEntry = await addEntry({ role: 'assistant', loadingSpinner: true, content: '' })
  if (!spinnerEntry) return

  try {
    // Step 1: find competitors
    const listRes = await fetch('/api/competitive-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userInput: projectName, projectContext: context, generateFull: false }),
    })
    if (!listRes.ok) {
      const text = await listRes.text()
      await updateEntry(spinnerEntry.id, {
        loadingSpinner: false,
        heading: '⚠️ Competitor analysis failed',
        content: `Could not find competitors.\n\nDetail: ${text}`,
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

    // Store competitors list in pending state for full analysis step
    setPendingCompetitors(listData.competitors)

  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error'
    await updateEntry(spinnerEntry.id, {
      loadingSpinner: false,
      heading: '⚠️ Competitor analysis failed',
      content: `Could not connect to the AI service.\n\nDetail: ${msg}`,
      actions: ['Run new competitor analysis', 'Complete User Context'],
    })
  }
}
```

- [ ] **Step 4: Add `pendingCompetitors` state and handle "Run full competitor analysis"**

Add a new state variable near `pendingResearch`:
```ts
const [pendingCompetitors, setPendingCompetitors] = useState<{ name: string; url: string; description: string }[]>([])
```

Add a new handler block in `handleAction`:

```ts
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
        content: `Could not generate the full analysis.\n\nDetail: ${text}`,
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
      content: `Could not connect to the AI service.\n\nDetail: ${msg}`,
      actions: ['Run new competitor analysis', 'Complete User Context'],
    })
  }
```

- [ ] **Step 5: Handle pending competitors context (user replied with more info)**

In the `pendingResearch` block added in Task 4 Step 5, add handling for `type === 'competitors'` after the research block:

```ts
if (type === 'competitors') {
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
        content: `Could not find competitors.\n\nDetail: ${text}`,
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
      content: `Could not connect to the AI service.\n\nDetail: ${msg}`,
      actions: ['Run new competitor analysis', 'Complete User Context'],
    })
  }
  return
}
```

- [ ] **Step 6: Verify TypeScript compiles**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npx tsc --noEmit 2>&1 | head -30
```

- [ ] **Step 7: Test in browser**
- Click "Competitor Analysis"
- Verify: spinner appears, then competitor list with links
- Click "Run full competitor analysis"
- Verify: spinner appears, then full analysis with "Download as PDF" button
- Click "Download as PDF" — verify print dialog appears

- [ ] **Step 8: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add "pages/[projectId]/understand.tsx"
git commit -m "feat: replace static Competitor Analysis flow with AI-generated report"
```

---

## Task 6: Cross-phase context injection — Define phase

**Files:**
- Modify: `pages/[projectId]/define.tsx`

When the Define phase builds `projectContext` to pass to API calls, include the research and competitor analysis results if they exist.

- [ ] **Step 1: Update the `projectContext` memo in `define.tsx`**

Find the current memo (around line 115):
```ts
const projectContext = useMemo(() => [
  project?.name ? `Project: ${project.name}` : '',
  ...entries.slice(-8).map(entry => `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.heading ? `${entry.heading}\n` : ''}${entry.content}`),
].filter(Boolean).join('\n\n'), [entries, project?.name])
```

Replace with:
```ts
const projectContext = useMemo(() => {
  const parts: string[] = []
  if (project?.name) parts.push(`Project: ${project.name}`)
  if (project?.researchResults?.research) {
    parts.push(`[Research Context — use as background]\n${project.researchResults.research}`)
  }
  if (project?.researchResults?.competitors) {
    parts.push(`[Competitor Analysis Context — use as background]\n${project.researchResults.competitors}`)
  }
  parts.push(...entries.slice(-8).map(entry =>
    `${entry.role === 'user' ? 'User' : 'Assistant'}: ${entry.heading ? `${entry.heading}\n` : ''}${entry.content}`
  ))
  return parts.filter(Boolean).join('\n\n')
}, [entries, project?.name, project?.researchResults])
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npx tsc --noEmit 2>&1 | head -20
```

- [ ] **Step 3: Test**
- Complete a research report in the Understand phase
- Navigate to Define phase
- Trigger any Define action (e.g., "Create persona template")
- Verify in the network tab that the POST to `/api/define` includes `projectContext` containing the research content

- [ ] **Step 4: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add "pages/[projectId]/define.tsx"
git commit -m "feat: include research results in Define phase projectContext for AI calls"
```

---

## Self-Review Checklist

Run through this after completing all tasks:

- [ ] `researchResults` fields (`research`, `competitors`, `researchHtml`, `competitorsHtml`, `updatedAt`) all used consistently across `types/project.ts`, `understand.tsx`, and `define.tsx`
- [ ] `updateEntry` imported and used correctly in `understand.tsx`
- [ ] Loading spinner renders and is replaced (not left as orphan)
- [ ] PDF button only appears when `entry.reportType` AND `entry.researchContent` are both set
- [ ] Re-run confirmation fires when report already exists (check `project?.researchResults?.research`)
- [ ] `saveProject` called after every successful report generation
- [ ] `pendingResearch` state reset (`setPendingResearch(null)`) before making the retry API call
- [ ] Error paths all replace the spinner with readable error messages + retry buttons
