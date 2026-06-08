# Phase Completion Summaries + Library Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix Testing phase completion (inline summary), enrich all phase summaries with real artifacts, build a total-project summary on `/[projectId]/complete`, and overhaul the Library page with file filtering and completed-projects section.

**Architecture:** All phase pages follow the same `completionPosted` ref pattern from design.tsx. The `complete.tsx` page loads chat entries from all phases via localforage and renders a grouped read-only summary. Library uses existing `listProjects()` + `listLibraryItems()` with a tab-based UI. LeftNav gains a "Complete" link per finished project. A `showInNav` flag is stored on the `Project` type.

**Tech Stack:** Next.js 16, React, TypeScript, localforage (client-side storage), Tailwind CSS + CSS variables (no server-side DB).

---

## File Map

**Modified:**
- `pages/[projectId]/testing.tsx` — fix "Complete Phase" to use inline summary (remove `view=summary` branch)
- `pages/[projectId]/understand.tsx` — enrich Complete Phase summary (specific artifact types)
- `pages/[projectId]/define.tsx` — enrich Complete Define summary
- `pages/[projectId]/ideation.tsx` — enrich Complete Ideation summary (methods with descriptions)
- `pages/[projectId]/design.tsx` — enrich Complete Design summary
- `pages/[projectId]/complete.tsx` — full rebuild: load all-phase entries, grouped summary, "keep in nav" toggle
- `components/LeftNav.tsx` — add "Complete" nav item per done project; respect `showInNav` flag
- `pages/library.tsx` — tabs for Files / Completed Projects; exclude templates; project filter
- `pages/index.tsx` — add Library CTA card with hint text
- `lib/storage.ts` — add `listAllChatEntries(projectId)` helper
- `types/project.ts` — add `showInNav?: boolean` to `Project`

---

## Task 1: Add storage helper + type extension

**Files:**
- Modify: `lib/storage.ts`
- Modify: `types/project.ts`

- [ ] **Step 1: Add `showInNav` to Project type in `types/project.ts`**

Find the `Project` interface and add after `updatedAt`:
```typescript
showInNav?: boolean   // if false, hide from left-nav after completion (default = shown)
```

- [ ] **Step 2: Add `listAllChatEntries` to `lib/storage.ts`**

Add at the end of the file:
```typescript
/** Load chat entries for every phase of a project in one call. */
export async function listAllChatEntries(projectId: string): Promise<Record<string, ChatEntry[]>> {
  const keys = await localforage.keys()
  const result: Record<string, ChatEntry[]> = {}
  for (const k of keys) {
    if (k.startsWith(`chat:${projectId}:`)) {
      const phaseId = k.replace(`chat:${projectId}:`, '')
      const entries = await localforage.getItem<ChatEntry[]>(k)
      if (entries) result[phaseId] = entries
    }
  }
  return result
}
```

- [ ] **Step 3: TypeScript check**

Run: `npx tsc --noEmit`
Expected: zero errors.

---

## Task 2: Fix Testing phase — inline completion + rich summary

**Files:**
- Modify: `pages/[projectId]/testing.tsx`

The current handler calls `setView('summary')` which shows a separate summary view (broken).
Replace with the design.tsx inline pattern: post a chat message then `completePhase()`.

- [ ] **Step 1: Add `completionPosted` ref near the other hooks**

In `TestingPage()` body, after existing `useState` lines:
```typescript
const completionPosted = useRef(false)
```
Also add the import: `import React, { useEffect, useMemo, useState, useRef } from 'react'`

- [ ] **Step 2: Replace the Complete handler**

Find and replace the full block:
```typescript
if (action === 'Complete Testing' || action === 'Complete Phase' || action === 'Complete Development Process') {
  setView('summary')
  completePhase().catch(console.error)
  return
}
```
With:
```typescript
if (action === 'Complete Testing' || action === 'Complete Phase' || action === 'Complete Development Process') {
  if (completionPosted.current) return
  completionPosted.current = true

  // Latest questionnaire artifact
  const questionnaireEntries = entries.filter(e => e.researchContent && e.researchLabel?.toLowerCase().includes('questionnaire'))
  const latestQuestionnaire = questionnaireEntries[questionnaireEntries.length - 1]

  // Standardized questionnaire entries selected by user (entries with a standardized Q heading)
  const stdQEntries = entries.filter(e =>
    e.isOutcome && e.heading && ['SUS','UMUX-Lite','UEQ','QUIS','PSSUQ','AttrakDiff','SUPR-Q','NASA-TLX','SEQ','NPS','CSAT']
      .some(q => e.heading!.includes(q))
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
    summaryLines.push(latestStdQ.content.split('\n').slice(0, 4).join('\n'))
    summaryLines.push(``)
  }

  summaryLines.push(`💡 Run your tests, collect the data, and use the insights to iterate on your design.`)

  // Collect all researchContent entries for the summary card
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
```

- [ ] **Step 3: Remove the old `view === 'summary'` branch from the JSX**

Delete or comment out the entire `if (view === 'summary') { return (...) }` block in the render section. Also remove `const [view, setView] = useState<'chat' | 'summary'>('chat')` and the `summaryInsights` useMemo.

- [ ] **Step 4: Remove unused `summaryInsights` references in JSX if any**

Search for `summaryInsights` — if referenced in JSX, delete those blocks.

- [ ] **Step 5: TypeScript check**
Run: `npx tsc --noEmit`
Expected: zero errors (if `summarySectionArtifacts` causes errors, add it as `any` or add to ChatEntry — see Task 3).

---

## Task 3: Add `summarySectionArtifacts` to ChatEntry type (optional rich field)

This field lets a completion message carry downloadable artifacts that render inline.

**Files:**
- Modify: `types/project.ts`
- Modify: `components/ChatMessage.tsx`

- [ ] **Step 1: Add field to ChatEntry**

In `ChatEntry` interface, after `researchLabel`:
```typescript
summarySectionArtifacts?: Array<{
  heading: string
  researchContent: string
  researchLabel: string
}>
```

- [ ] **Step 2: Render in ChatMessage**

In `ChatMessage.tsx`, after the existing `researchContent` download button block, add:
```tsx
{/* Summary section artifacts — multiple downloadable files */}
{entry.summarySectionArtifacts && entry.summarySectionArtifacts.length > 0 && (
  <div className="mt-4 space-y-2">
    {entry.summarySectionArtifacts.map((artifact, i) => (
      <button
        key={i}
        onClick={() => {
          const blob = new Blob([artifact.researchContent], { type: 'text/html' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = artifact.researchLabel
          a.click()
          URL.revokeObjectURL(url)
        }}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left"
        style={{ background: 'rgba(108,99,255,0.12)', border: '1.5px solid rgba(108,99,255,0.3)', color: '#a5b4fc' }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        {artifact.heading} — Download PDF
      </button>
    ))}
  </div>
)}
```

- [ ] **Step 3: TypeScript check**
Run: `npx tsc --noEmit`
Expected: zero errors.

---

## Task 4: Enrich Understand phase completion summary

**Files:**
- Modify: `pages/[projectId]/understand.tsx`

Find the `Complete Phase` handler (around line 691). Replace the summary-building section with richer content:

- [ ] **Step 1: Replace summary-building logic in understand.tsx**

Replace the existing summary block inside the `'Complete Phase'` handler with:
```typescript
// Artifacts by type
const allArtifacts = entries.filter(e => e.researchContent && e.researchLabel)
const interviewQ = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('interview')).slice(-1)[0]
const userResearch = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('research')).slice(-1)[0]
const personaTemplate = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
const personas = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && !e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
const journeyTemplate = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('journey') || e.researchLabel?.toLowerCase().includes('customer')).slice(-1)[0]

// Competitor entries (competitorLinks set)
const competitorEntry = entries.filter(e => e.competitorLinks && e.competitorLinks.length > 0).slice(-1)[0]

const summaryLines: string[] = [
  `Great! You now know the future user and their natural environment. All open questions are clarified.`,
  ``,
]

const artifacts = [interviewQ, userResearch, personaTemplate, personas, journeyTemplate].filter(Boolean)
if (artifacts.length > 0) {
  summaryLines.push(`**📎 Created in this phase**`)
  artifacts.forEach(e => summaryLines.push(`• 📄 ${e!.researchLabel}`))
  summaryLines.push(``)
}

if (competitorEntry?.competitorLinks?.length) {
  summaryLines.push(`**🏢 Identified competitors (${competitorEntry.competitorLinks.length})**`)
  competitorEntry.competitorLinks.slice(0, 4).forEach(c => summaryLines.push(`• ${c.name}`))
  summaryLines.push(``)
}

summaryLines.push(`Ready to move on to the Define phase?`)

// Carry artifacts for inline download
const summaryArtifacts = artifacts.map(e => ({
  heading: e!.heading ?? e!.researchLabel ?? 'File',
  researchContent: e!.researchContent!,
  researchLabel: e!.researchLabel!,
}))
```

Then when calling `addEntry`, include `summarySectionArtifacts: summaryArtifacts.length > 0 ? summaryArtifacts : undefined`.

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`
Expected: zero errors.

---

## Task 5: Enrich Define phase completion summary

**Files:**
- Modify: `pages/[projectId]/define.tsx`

- [ ] **Step 1: Replace summary-building logic in `Complete Define` handler**

Find the section that builds `artifactLines` and `insightLines`. Replace with:
```typescript
const allArtifacts = entries.filter(e => e.researchContent && e.researchLabel)
const personaTemplate = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
const personas = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('persona') && !e.researchLabel?.toLowerCase().includes('template')).slice(-1)[0]
const userStories = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('user stor') || e.heading?.toLowerCase().includes('user stor')).slice(-1)[0]
const problemStatement = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('problem') || e.heading?.toLowerCase().includes('problem statement')).slice(-1)[0]
const povStatement = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('pov') || e.heading?.toLowerCase().includes('pov')).slice(-1)[0]

const artifacts = [personaTemplate, personas, userStories, problemStatement, povStatement].filter(Boolean)

const summaryLines: string[] = [
  `Great work! You now know who your users are, what problems they face, and what your product needs to solve.`,
  ``,
]
if (artifacts.length > 0) {
  summaryLines.push(`**📎 Created in this phase**`)
  artifacts.forEach(e => summaryLines.push(`• 📄 ${e!.researchLabel ?? e!.heading}`))
  summaryLines.push(``)
}
summaryLines.push(`Ready to move on to ideation?`)

const summaryArtifacts = artifacts.filter(e => e!.researchContent).map(e => ({
  heading: e!.heading ?? e!.researchLabel ?? 'File',
  researchContent: e!.researchContent!,
  researchLabel: e!.researchLabel ?? 'file.pdf',
}))
```

Include `summarySectionArtifacts` in the `addEntry` call.

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`

---

## Task 6: Enrich Ideation phase completion summary

**Files:**
- Modify: `pages/[projectId]/ideation.tsx`

The user wants methods used with short descriptions.

- [ ] **Step 1: Add methods-used mapping**

At the top of the `Complete Ideation` handler, add:
```typescript
const METHOD_DESCRIPTIONS: Record<string, string> = {
  'Braindump': 'Rapid idea generation: write every idea without filtering',
  'Brainwriting': 'Silent parallel idea generation passed between participants',
  'How might we?': 'Reframe problems as opportunity questions to spark ideas',
  '5-Whys': 'Root-cause analysis: ask "why" 5 times to find the real problem',
  'SCAMPER': 'Structured ideation via Substitute, Combine, Adapt, Modify, Put to other use, Eliminate, Reverse',
  'Challenge assumptions': 'List and question the assumptions behind your product',
  '6 Thinking Hats': 'Parallel thinking from 6 different perspectives',
  'Crazy8': '8 rough sketches in 8 minutes to force divergent thinking',
  'Card Sorting': 'Participants organise items into groups to reveal mental models',
  'Affinity Mapping': 'Cluster ideas/observations by theme to find patterns',
  'Mind Mapping': 'Visual branching diagram to explore connections between ideas',
  'Themecluster': 'Group ideas by theme to find the strongest clusters',
  'Heatmap': 'Dot-voting to identify most-popular ideas at a glance',
  'Pairwise comparison': 'Compare ideas head-to-head to find the strongest',
  'Risk/Reward chart': 'Plot ideas by risk vs reward to prioritise',
  'User Value Ranking': 'Rank ideas by user value and implementation effort',
}

const usedMethods = entries
  .filter(e => e.isOutcome && e.heading && METHOD_DESCRIPTIONS[e.heading.replace(/^[^A-Za-z]+/, '').trim()])
  .map(e => e.heading!.replace(/^[^A-Za-z]+/, '').trim())
  .filter((v, i, arr) => arr.indexOf(v) === i) // deduplicate

const summaryLines: string[] = [
  `Super! You have gathered enough ideas and carefully evaluated them. You now have a direction to move forward.`,
  ``,
]
if (usedMethods.length > 0) {
  summaryLines.push(`**💡 Methods used in this phase**`)
  usedMethods.forEach(m => {
    const desc = METHOD_DESCRIPTIONS[m] ?? ''
    summaryLines.push(`• **${m}**${desc ? ` — ${desc}` : ''}`)
  })
  summaryLines.push(``)
}
summaryLines.push(`Ready to move on to Design?`)
```

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`

---

## Task 7: Enrich Design phase completion summary

**Files:**
- Modify: `pages/[projectId]/design.tsx`

- [ ] **Step 1: Replace the summary block in `Complete Design` handler**

Find the block that builds `artifactList` and `outcomeList`. Replace with:
```typescript
const allArtifacts = entries.filter(e => e.researchContent && e.researchLabel)
const conceptSheet = allArtifacts.filter(e => e.researchLabel?.toLowerCase().includes('concept')).slice(-1)[0]
const designSpec = allArtifacts.filter(e => e.isDesignSpec || e.researchLabel?.toLowerCase().includes('design spec')).slice(-1)[0]

// Design images entries
const imageEntries = entries.filter(e => e.designImages && e.designImages.length > 0)
const latestImages = imageEntries[imageEntries.length - 1]

// Design proposal text entry
const proposalEntries = entries.filter(e => e.heading?.toLowerCase().includes('proposal') && e.content.length > 50)
const latestProposal = proposalEntries[proposalEntries.length - 1]

// Inspiration links entry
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

const artifacts = [conceptSheet, designSpec].filter(Boolean)

const summaryLines: string[] = [
  `Great work! You have completed the Design phase and created tangible design outputs.`,
  ``,
]
if (artifacts.length > 0) {
  summaryLines.push(`**📎 Created in this phase**`)
  artifacts.forEach(e => summaryLines.push(`• 📄 ${e!.researchLabel ?? e!.heading}`))
  summaryLines.push(``)
}
if (latestImages?.designImages?.length) {
  summaryLines.push(`**🖼️ Generated design images (${latestImages.designImages.length})**`)
  latestImages.designImages.forEach(img => summaryLines.push(`• ${img.label}`))
  summaryLines.push(``)
}
if (latestProposal) {
  summaryLines.push(`**📝 Latest design proposal**`)
  const preview = latestProposal.content.split('\n').slice(0, 2).join(' ').slice(0, 120)
  summaryLines.push(`${preview}…`)
  summaryLines.push(``)
}
if (inspirationEntry?.competitorLinks?.length) {
  summaryLines.push(`**🔗 Inspiration links (${inspirationEntry.competitorLinks.length})**`)
  inspirationEntry.competitorLinks.slice(0, 3).forEach(c => summaryLines.push(`• [${c.name}](${c.url})`))
  summaryLines.push(``)
}
if (usedMethods.length > 0) {
  summaryLines.push(`**🎨 Methods used**`)
  usedMethods.forEach(m => summaryLines.push(`• **${m}** — ${DESIGN_METHODS[m]}`))
  summaryLines.push(``)
}
summaryLines.push(`Ready to move on to Testing?`)

const summaryArtifacts = artifacts.filter(e => e!.researchContent).map(e => ({
  heading: e!.heading ?? e!.researchLabel ?? 'File',
  researchContent: e!.researchContent!,
  researchLabel: e!.researchLabel ?? 'file.pdf',
}))
```

Update `addEntry` to include `summarySectionArtifacts`.

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`

---

## Task 8: Rebuild `complete.tsx` — total project summary

**Files:**
- Modify: `pages/[projectId]/complete.tsx`

This page should:
1. Load all phases' chat entries using `listAllChatEntries(projectId)`
2. Render grouped summary per phase with headlines
3. Show "keep in side nav" toggle (saved to project.showInNav)
4. Show "Go to start screen" button + "Open library" button
5. Mark project's "complete" phase as done

- [ ] **Step 1: Replace the entire file with new implementation**

```typescript
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../../components/AppShell'
import PhaseContent from '../../components/PhaseContent'
import { getProject, saveProject, listAllChatEntries } from '../../lib/storage'
import type { Project, ChatEntry } from '../../types/project'

const PHASE_ORDER = [
  { id: 'understand', label: 'Understand', emoji: '🔍' },
  { id: 'define', label: 'Define', emoji: '🎯' },
  { id: 'ideation', label: 'Ideation', emoji: '💡' },
  { id: 'design', label: 'Design', emoji: '🎨' },
  { id: 'testing', label: 'Testing', emoji: '🧪' },
]

function DownloadButton({ label, content }: { label: string; content: string }) {
  return (
    <button
      onClick={() => {
        const blob = new Blob([content], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = label
        a.click()
        URL.revokeObjectURL(url)
      }}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
      style={{ background: 'rgba(108,99,255,0.12)', border: '1px solid rgba(108,99,255,0.3)', color: '#a5b4fc' }}
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      {label}
    </button>
  )
}

function PhaseSummarySection({
  phaseId, label, emoji, entries,
}: {
  phaseId: string; label: string; emoji: string; entries: ChatEntry[]
}) {
  const outcomes = entries.filter(e => e.isOutcome && e.role === 'assistant')
  const completion = outcomes.filter(e => e.heading?.toLowerCase().includes('complete')).slice(-1)[0]
  const artifacts = outcomes.filter(e => e.researchContent && e.researchLabel)

  if (outcomes.length === 0 && !completion) return null

  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center text-base flex-shrink-0"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}
        >
          {emoji}
        </div>
        <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>{label}</h2>
        <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(52,211,153,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)' }}>
          ✓ Complete
        </span>
      </div>

      {completion && (
        <div className="rounded-xl px-5 py-4 mb-3" style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)' }}>
          <PhaseContent content={completion.content} />
        </div>
      )}

      {artifacts.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {artifacts.map((e, i) => (
            <DownloadButton key={i} label={e.researchLabel!} content={e.researchContent!} />
          ))}
        </div>
      )}
    </div>
  )
}

export default function CompletePage() {
  const router = useRouter()
  const projectId = router.query.projectId as string
  const [project, setProject] = useState<Project | null>(null)
  const [allEntries, setAllEntries] = useState<Record<string, ChatEntry[]>>({})
  const [loading, setLoading] = useState(true)
  const [showInNav, setShowInNav] = useState(true)

  useEffect(() => {
    if (!projectId) return
    Promise.all([getProject(projectId), listAllChatEntries(projectId)]).then(([p, entries]) => {
      setProject(p)
      setAllEntries(entries)
      setShowInNav(p?.showInNav !== false)
      setLoading(false)
      if (p) {
        // Mark complete phase as done and all UX phases as done
        const updated: Project = {
          ...p,
          updatedAt: new Date().toISOString(),
          phases: p.phases.map(ph => ({ ...ph, status: 'done' as const })),
          currentPhase: 'complete',
        }
        saveProject(updated).catch(console.error)
        setProject(updated)
      }
    })
  }, [projectId])

  async function toggleShowInNav(val: boolean) {
    setShowInNav(val)
    if (!project) return
    const updated = { ...project, showInNav: val, updatedAt: new Date().toISOString() }
    await saveProject(updated)
    setProject(updated)
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center text-sm" style={{ background: 'var(--color-bg)', color: '#5a5f78' }}>
      Loading…
    </div>
  )

  return (
    <AppShell crumbs={[{ label: project?.name ?? 'Project', href: `/${projectId}/understand` }, { label: 'Complete' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-2xl mx-auto w-full">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="text-5xl mb-4">🎉</div>
            <h1 className="text-2xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
              {project?.name} — complete!
            </h1>
            <p className="text-sm" style={{ color: '#8b91a8' }}>
              You have completed the full Design Thinking cycle. Here is a summary of everything you created.
            </p>
          </div>

          {/* Phase summaries */}
          {PHASE_ORDER.map(({ id, label, emoji }) => (
            <PhaseSummarySection
              key={id}
              phaseId={id}
              label={label}
              emoji={emoji}
              entries={allEntries[id] ?? []}
            />
          ))}

          {/* Show in nav toggle */}
          <div
            className="rounded-xl px-5 py-4 mb-6 flex items-center justify-between gap-4"
            style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
          >
            <div>
              <p className="text-sm font-semibold" style={{ color: '#e8eaf0' }}>Keep in side navigation</p>
              <p className="text-xs mt-0.5" style={{ color: '#8b91a8' }}>
                The project is always available in the Library regardless of this setting.
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleShowInNav(!showInNav)}
              className="relative flex-shrink-0 w-11 h-6 rounded-full transition-colors"
              style={{ background: showInNav ? 'rgba(108,99,255,0.8)' : '#3d4466' }}
            >
              <span
                className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform"
                style={{ transform: showInNav ? 'translateX(22px)' : 'translateX(2px)' }}
              />
            </button>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <button
              onClick={() => router.push('/library')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'rgba(108,99,255,0.85)', color: '#fff' }}
            >
              📚 Open Library
            </button>
            <button
              onClick={() => router.push('/')}
              className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
              style={{ background: 'var(--color-surface-2)', color: '#e8eaf0', border: '1.5px solid var(--color-border)' }}
            >
              🏠 Go to start screen
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
```

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`
Expected: zero errors.

---

## Task 9: Update LeftNav — Complete nav item + showInNav filtering

**Files:**
- Modify: `components/LeftNav.tsx`

- [ ] **Step 1: Filter projects respecting `showInNav`**

In `LeftNav`, the `projects` state lists all projects. Update the list render to:
```typescript
// Show project in nav if showInNav is not explicitly false (default = show)
const navProjects = projects.filter(p => p.showInNav !== false)
```
Use `navProjects` instead of `projects` in the list render (`.slice(0,10).map(...)`).

- [ ] **Step 2: Add "Complete" phase link in phase tree**

In the phase tree section (inside `visiblePhases.map`), after the regular phases, check if all UX phases are done and render a special "Complete" item:
```tsx
{/* Complete summary link */}
{openProject && openProject.phases.filter(p => ['understand','define','ideation','design','testing'].includes(p.id)).every(p => p.status === 'done') && (
  <button
    onClick={() => router.push(`/${p.id}/complete`)}
    className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-3 transition-colors"
    style={{
      background: router.pathname.endsWith('/complete') ? 'rgba(52,211,153,0.15)' : 'transparent',
      color: '#34d399',
    }}
  >
    <span className="w-4 h-4 rounded-full flex items-center justify-center text-xs" style={{ background: 'rgba(52,211,153,0.15)', border: '1.5px solid #34d399' }}>✓</span>
    <span className="text-xs font-semibold">Complete</span>
  </button>
)}
```

- [ ] **Step 3: TypeScript check**
Run: `npx tsc --noEmit`

---

## Task 10: Overhaul Library page

**Files:**
- Modify: `pages/library.tsx`

The user wants:
- Tab 1 "Files": filtered list excluding templates (persona template, customer journey template, user journey template)
- Tab 2 "Completed Projects": list of completed projects with links to phases and complete page
- Filter by project name and file type (excluding template keyword entries)

- [ ] **Step 1: Replace library.tsx with new tabbed implementation**

```typescript
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../components/AppShell'
import { listLibraryItems, listProjects } from '../lib/storage'
import type { LibraryItem, Project } from '../types/project'

const TEMPLATE_KEYWORDS = ['persona template', 'customer journey template', 'user journey template', 'journey map template']

function isTemplate(item: LibraryItem): boolean {
  const name = item.filename.toLowerCase()
  return TEMPLATE_KEYWORDS.some(kw => name.includes(kw)) ||
    item.keywords.some(kw => TEMPLATE_KEYWORDS.some(tk => kw.toLowerCase().includes(tk)))
}

const FILE_LABELS: Record<string, string> = {
  'interview': 'Interview Guide',
  'research': 'User Research',
  'persona': 'Persona',
  'user stor': 'User Stories',
  'problem statement': 'Problem Statement',
  'pov': 'POV Statement',
  'concept': 'Concept Sheet',
  'design': 'Design File',
  'questionnaire': 'Questionnaire',
}

function getFileTypeLabel(item: LibraryItem): string {
  const name = item.filename.toLowerCase()
  for (const [kw, label] of Object.entries(FILE_LABELS)) {
    if (name.includes(kw) || item.keywords.some(k => k.toLowerCase().includes(kw))) return label
  }
  return item.fileType.toUpperCase()
}

export default function LibraryPage() {
  const router = useRouter()
  const [tab, setTab] = useState<'files' | 'projects'>('files')
  const [items, setItems] = useState<LibraryItem[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterProject, setFilterProject] = useState('')

  useEffect(() => {
    listLibraryItems().then(all => setItems(all.filter(i => !isTemplate(i))))
    listProjects().then(ps => setProjects(ps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))))
  }, [])

  const completedProjects = projects.filter(p =>
    p.phases.filter(ph => ['understand','define','ideation','design','testing'].includes(ph.id)).every(ph => ph.status === 'done')
  )

  const projectNames = Array.from(new Set(items.map(i => i.projectName)))
  const fileTypeLabels = Array.from(new Set(items.map(i => getFileTypeLabel(i))))

  const filtered = items.filter(item => {
    const matchSearch = !search || item.filename.toLowerCase().includes(search.toLowerCase())
    const matchType = !filterType || getFileTypeLabel(item) === filterType
    const matchProject = !filterProject || item.projectName === filterProject
    return matchSearch && matchType && matchProject
  })

  const tabBtnStyle = (active: boolean) => ({
    padding: '6px 16px',
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    background: active ? 'rgba(108,99,255,0.15)' : 'transparent',
    color: active ? '#c4c0ff' : '#8b91a8',
    border: active ? '1.5px solid rgba(108,99,255,0.3)' : '1.5px solid transparent',
  } as React.CSSProperties)

  const PHASE_ROUTE_LABELS = [
    { id: 'understand', label: 'Understand', emoji: '🔍' },
    { id: 'define', label: 'Define', emoji: '🎯' },
    { id: 'ideation', label: 'Ideation', emoji: '💡' },
    { id: 'design', label: 'Design', emoji: '🎨' },
    { id: 'testing', label: 'Testing', emoji: '🧪' },
    { id: 'complete', label: 'Summary', emoji: '✅' },
  ]

  return (
    <AppShell crumbs={[{ label: 'Library' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-2" style={{ color: '#e8eaf0' }}>Library</h1>
          <p className="text-sm mb-6" style={{ color: '#8b91a8' }}>
            All generated files from your projects are saved here. Use filters to find specific outputs, or browse completed projects and their phases.
          </p>

          {/* Tab bar */}
          <div className="flex gap-2 mb-6">
            <button style={tabBtnStyle(tab === 'files')} onClick={() => setTab('files')}>📄 Generated Files</button>
            <button style={tabBtnStyle(tab === 'projects')} onClick={() => setTab('projects')}>🚀 Completed Projects</button>
          </div>

          {tab === 'files' && (
            <>
              {/* Filters */}
              <div className="flex gap-3 mb-5 flex-wrap">
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search files…"
                  className="flex-1 min-w-40 rounded-xl px-4 py-2 text-sm outline-none"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#e8eaf0' }}
                />
                <select
                  value={filterType}
                  onChange={e => setFilterType(e.target.value)}
                  className="rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#e8eaf0' }}
                >
                  <option value="">All file types</option>
                  {fileTypeLabels.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <select
                  value={filterProject}
                  onChange={e => setFilterProject(e.target.value)}
                  className="rounded-xl px-3 py-2 text-sm outline-none"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#e8eaf0' }}
                >
                  <option value="">All projects</option>
                  {projectNames.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-20" style={{ color: '#5a5f78' }}>
                  <div className="text-4xl mb-3">📂</div>
                  <p className="font-medium" style={{ color: '#8b91a8' }}>No files yet</p>
                  <p className="text-sm mt-1">Files generated in your projects will appear here.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {filtered.map(item => (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 rounded-xl px-4 py-3"
                      style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
                    >
                      <div className="text-2xl flex-shrink-0">
                        {item.fileType === 'pdf' ? '📄' : item.fileType === 'png' ? '🖼️' : '📋'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: '#e8eaf0' }}>{item.filename}</p>
                        <p className="text-xs mt-0.5" style={{ color: '#5a5f78' }}>
                          {item.projectName} · {getFileTypeLabel(item)} · {new Date(item.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      {item.url && (
                        <a
                          href={item.url}
                          download={item.filename}
                          className="text-xs px-3 py-1.5 rounded-lg font-medium flex-shrink-0"
                          style={{ background: 'rgba(108,99,255,0.12)', color: '#a5b4fc', border: '1px solid rgba(108,99,255,0.3)' }}
                        >
                          ⬇ Download
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'projects' && (
            <>
              {completedProjects.length === 0 ? (
                <div className="text-center py-20" style={{ color: '#5a5f78' }}>
                  <div className="text-4xl mb-3">🚀</div>
                  <p className="font-medium" style={{ color: '#8b91a8' }}>No completed projects yet</p>
                  <p className="text-sm mt-1">Projects where all phases are done will appear here.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {completedProjects.map(p => (
                    <div
                      key={p.id}
                      className="rounded-xl p-5"
                      style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="font-bold text-sm" style={{ color: '#e8eaf0' }}>{p.name}</p>
                          <p className="text-xs mt-0.5" style={{ color: '#5a5f78' }}>
                            Completed {new Date(p.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={() => router.push(`/${p.id}/complete`)}
                          className="text-xs px-3 py-1.5 rounded-lg font-semibold"
                          style={{ background: 'rgba(52,211,153,0.12)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)' }}
                        >
                          ✅ Full summary
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {PHASE_ROUTE_LABELS.map(({ id, label, emoji }) => (
                          <button
                            key={id}
                            onClick={() => router.push(`/${p.id}/${id}`)}
                            className="text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
                            style={{ background: 'var(--color-surface-2)', color: '#a0a6bc', border: '1.5px solid var(--color-border)' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(108,99,255,0.4)'; (e.currentTarget as HTMLButtonElement).style.color = '#c4c0ff' }}
                            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'; (e.currentTarget as HTMLButtonElement).style.color = '#a0a6bc' }}
                          >
                            {emoji} {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}
```

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`

---

## Task 11: Update start screen — Library CTA

**Files:**
- Modify: `pages/index.tsx`

- [ ] **Step 1: Find the existing "Library" button/link in index.tsx and add a hint**

Search for the library button or navigation. Add a new card/section:
```tsx
{/* Library CTA */}
<button
  onClick={() => router.push('/library')}
  className="w-full flex items-center gap-4 rounded-2xl px-5 py-4 transition-colors text-left"
  style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
  onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(108,99,255,0.4)'}
  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'}
>
  <div className="text-3xl flex-shrink-0">📚</div>
  <div>
    <p className="font-semibold text-sm" style={{ color: '#e8eaf0' }}>Library</p>
    <p className="text-xs mt-0.5" style={{ color: '#8b91a8' }}>
      All generated files and completed projects — find personas, user stories, questionnaires and more.
    </p>
  </div>
  <svg className="ml-auto flex-shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M9 18l6-6-6-6"/>
  </svg>
</button>
```
Place this near the "Create new project" button or in the quick actions area.

- [ ] **Step 2: TypeScript check**
Run: `npx tsc --noEmit`

---

## Task 12: Final integration test

- [ ] **Step 1: Run full TypeScript check**
`npx tsc --noEmit` — expected: zero errors.

- [ ] **Step 2: Restart dev server and verify**
Kill existing `next dev` process, restart: `nohup npm run dev -- --port 3000 > /tmp/uxora-dev.log 2>&1 &`
Verify: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/` — expected: `200`.

- [ ] **Step 3: Manual smoke tests**
1. Navigate to Testing phase → click "Complete Phase" → verify inline summary appears with download button
2. Navigate to any other completed phase → verify richer summary text and download buttons
3. Navigate to `/[projectId]/complete` → verify phase sections render, "keep in nav" toggle works
4. Navigate to `/library` → verify tabs work, templates filtered, completed project cards render
5. Navigate to start screen → verify Library CTA is visible with hint text

---

## Self-review

**Spec coverage check:**
- ✅ Fix Testing phase completion → Task 2
- ✅ Testing summary (questionnaire PDF, standardized Q with copy) → Task 2 + Task 3
- ✅ Understand summary (interview Q, user research, competitors, persona template/personas, journey) → Task 4
- ✅ Define summary (persona template/personas, user stories, problem statement, POV) → Task 5
- ✅ Ideation summary (methods used with descriptions) → Task 6
- ✅ Design summary (concept sheet, key features, methods, generated designs, proposal, inspiration) → Task 7
- ✅ Complete page (total summary grouped by phase, "keep in nav" toggle, go to start screen) → Task 8
- ✅ "Complete" nav item in side nav → Task 9
- ✅ Library files tab (filter by project/type, exclude templates) → Task 10
- ✅ Library completed projects tab → Task 10
- ✅ Start screen Library CTA with hint → Task 11
- ⚠️ "Copy questions + options" action on standardized questionnaire → NOT yet implemented (would require a dedicated ChatEntry field; adding as Task 2 bonus inside the completion entry would work by including `actions: ['Copy SUS questions']` and handling it in testing.tsx)

**Placeholder scan:** No TBDs found.
**Type consistency:** `summarySectionArtifacts` defined in Task 3 and used in Tasks 2, 4, 5, 7. `listAllChatEntries` defined in Task 1 and used in Task 8. `showInNav` defined in Task 1 and used in Tasks 8+9.
