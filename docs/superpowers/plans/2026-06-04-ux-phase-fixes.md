# UX Phase & Navigation Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix side navigation phase visibility/interaction, project-start UX, Define phase template/completion bugs, and Understand phase summary display.

**Architecture:** All changes are purely client-side (React/Next.js pages + lib). No backend schema changes needed except updating the AI prompt for personas. PPTX generation uses `pptxgenjs` client-side library. A custom DOM event (`uxora:project-updated`) bridges the gap between `saveProject()` and LeftNav rehydration.

**Tech Stack:** Next.js 16, React 19, TypeScript, localforage, pptxgenjs (new)

---

## File Map

| File | Change |
|---|---|
| `components/LeftNav.tsx` | Don't navigate on project name click; listen for `uxora:project-updated`; show current phase as navigable |
| `lib/storage.ts` | Dispatch `uxora:project-updated` event after `saveProject` |
| `pages/[projectId]/project-start.tsx` | Skip "name" step when project already has a name |
| `components/PhaseContent.tsx` | Support `[ADAPTED_BANNER]` marker to render AdaptedBanner inline |
| `pages/[projectId]/define.tsx` | Move banner, fix UJ/CJM checkboxes, context check for stories, complete phase, summary persistence |
| `pages/[projectId]/understand.tsx` | Show completion summary at top; keep Start Define button visible |
| `lib/exportPptx.ts` | NEW – client-side PPTX generation for persona, user journey, CJM templates |
| `pages/api/define.ts` | Add persona image placeholder; update UJ/CJM to blank template instructions |
| `package.json` | Add `pptxgenjs` dependency |

---

### Task 1: Install pptxgenjs

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install the library**

Run in `/Users/vw4absz/Documents/I&I 🪄/UXORA`:
```bash
npm install pptxgenjs
```
Expected: `pptxgenjs` added to `node_modules` and `package.json` dependencies.

- [ ] **Step 2: Verify it installed**

```bash
node -e "const p = require('pptxgenjs'); console.log(typeof p)"
```
Expected: `function`

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "feat: add pptxgenjs for PPTX template export"
```

---

### Task 2: Create PPTX export library

**Files:**
- Create: `lib/exportPptx.ts`

- [ ] **Step 1: Create the file**

```typescript
// lib/exportPptx.ts
// Client-side PPTX template generation using pptxgenjs
// All slides are landscape (10 x 5.63 inches = 25.4 x 14.3 cm)

import PptxGenJS from 'pptxgenjs'

const DARK_BG = '0e0f1a'
const ACCENT = '6c63ff'
const TEXT_PRIMARY = 'e8eaf0'
const TEXT_MUTED = 'a0a6bc'
const BORDER = '2a2d3e'

function makePptx(): PptxGenJS {
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_WIDE'  // 13.33 x 7.5 inches landscape
  pptx.defineLayout({ name: 'WIDE', width: 13.33, height: 7.5 })
  pptx.layout = 'WIDE'
  return pptx
}

function addHeaderBar(slide: PptxGenJS.Slide, title: string, subtitle: string) {
  slide.addShape('rect', { x: 0, y: 0, w: '100%', h: 1.0, fill: { color: ACCENT }, line: { color: ACCENT } })
  slide.addText(title, {
    x: 0.3, y: 0.1, w: 9, h: 0.5,
    fontSize: 20, bold: true, color: 'FFFFFF', fontFace: 'Calibri',
  })
  slide.addText(subtitle, {
    x: 0.3, y: 0.55, w: 9, h: 0.35,
    fontSize: 11, color: 'DDDDFF', fontFace: 'Calibri',
  })
}

function addPlaceholderBox(
  slide: PptxGenJS.Slide,
  label: string,
  x: number, y: number, w: number, h: number,
  hint = 'Enter content here…',
) {
  slide.addShape('rect', { x, y, w, h, fill: { color: '14162a' }, line: { color: BORDER, pt: 1 } })
  slide.addText(label, {
    x: x + 0.1, y: y + 0.08, w: w - 0.2, h: 0.28,
    fontSize: 9, bold: true, color: ACCENT, fontFace: 'Calibri',
  })
  slide.addText(hint, {
    x: x + 0.1, y: y + 0.36, w: w - 0.2, h: h - 0.5,
    fontSize: 9, color: TEXT_MUTED, fontFace: 'Calibri', italic: true, valign: 'top',
  })
}

// ── Persona ──────────────────────────────────────────────────────────────────

export interface PersonaFields {
  image: boolean
  'basic-data': boolean
  'demographic-data': boolean
  'user-context': boolean
  'goals-needs': boolean
  'pain-points': boolean
  motivation: boolean
  behavior: boolean
  quote: boolean
}

export function generatePersonaPptx(selectedFieldIds: string[]): void {
  const fields = new Set(selectedFieldIds)
  const pptx = makePptx()

  // Generate 2 persona slides
  for (let i = 1; i <= 2; i++) {
    const slide = pptx.addSlide()
    slide.background = { color: DARK_BG }
    addHeaderBar(slide, `Persona ${i}`, 'Replace with a memorable persona name')

    // Left column: photo + basic data
    let leftY = 1.15

    if (fields.has('image')) {
      slide.addShape('rect', { x: 0.3, y: leftY, w: 2.4, h: 2.4, fill: { color: '1a1d2e' }, line: { color: BORDER, pt: 1 } })
      slide.addText('📷\nAdd Photo', {
        x: 0.3, y: leftY, w: 2.4, h: 2.4,
        fontSize: 13, color: TEXT_MUTED, align: 'center', valign: 'middle', fontFace: 'Calibri',
      })
      leftY += 2.5
    }

    if (fields.has('basic-data')) {
      addPlaceholderBox(slide, 'Basic Data', 0.3, leftY, 2.4, 1.1, 'Name, Age, Job title, Location')
      leftY += 1.2
    }

    if (fields.has('demographic-data')) {
      addPlaceholderBox(slide, 'Demographic Data', 0.3, leftY, 2.4, 1.0, 'Education, Family, Income')
      leftY += 1.1
    }

    // Right columns
    let rightCol1X = 3.0
    let rightCol2X = 7.5
    let rightY = 1.15

    const rightBoxH = 1.5

    if (fields.has('goals-needs')) {
      addPlaceholderBox(slide, '🎯 Goals & Needs', rightCol1X, rightY, 4.2, rightBoxH, '• Primary goal\n• Secondary goal\n• Key need')
    }
    if (fields.has('pain-points')) {
      addPlaceholderBox(slide, '😤 Pain Points & Challenges', rightCol2X, rightY, 5.5, rightBoxH, '• Pain point 1\n• Pain point 2\n• Challenge')
    }
    rightY += rightBoxH + 0.15

    if (fields.has('user-context')) {
      addPlaceholderBox(slide, '💻 User Context', rightCol1X, rightY, 4.2, rightBoxH, 'Devices used, usage scenarios, technical requirements')
    }
    if (fields.has('motivation')) {
      addPlaceholderBox(slide, '💡 Motivation & Point of View', rightCol2X, rightY, 5.5, rightBoxH, 'What motivates them? How do they see the world?')
    }
    rightY += rightBoxH + 0.15

    if (fields.has('behavior')) {
      addPlaceholderBox(slide, '🔄 Behavior & Usage Patterns', rightCol1X, rightY, 4.2, rightBoxH, 'Frequency, typical tasks, routines')
    }
    if (fields.has('quote')) {
      addPlaceholderBox(slide, '💬 Quote or Motto', rightCol2X, rightY, 5.5, rightBoxH, '"Type a memorable quote that represents this persona"')
    }
  }

  pptx.writeFile({ fileName: 'Persona_Template.pptx' })
}

// ── User Journey ──────────────────────────────────────────────────────────────

export function generateUserJourneyPptx(selectedFieldIds: string[]): void {
  const fields = new Set(selectedFieldIds)
  const pptx = makePptx()

  for (let i = 1; i <= 2; i++) {
    const slide = pptx.addSlide()
    slide.background = { color: DARK_BG }
    addHeaderBar(slide, `User Journey ${i}`, 'Persona: [Name] · Scenario: [Describe the scenario]')

    const phases = ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Phase 5']
    const colW = (13.33 - 0.6) / phases.length
    const startX = 0.3
    let rowY = 1.15

    // Phase header row
    phases.forEach((ph, idx) => {
      slide.addShape('rect', {
        x: startX + idx * colW, y: rowY, w: colW - 0.05, h: 0.45,
        fill: { color: '1c1e32' }, line: { color: ACCENT, pt: 1 },
      })
      slide.addText(ph, {
        x: startX + idx * colW + 0.05, y: rowY, w: colW - 0.1, h: 0.45,
        fontSize: 10, bold: true, color: TEXT_PRIMARY, align: 'center', fontFace: 'Calibri',
      })
    })
    rowY += 0.5

    const rows: Array<{ key: string; label: string; hint: string }> = [
      { key: 'touchpoints', label: 'Touchpoints', hint: 'e.g. Website, App, Store' },
      { key: 'channels', label: 'Channels & Platforms', hint: 'e.g. Mobile, Desktop, In-person' },
      { key: 'emotions', label: 'Emotions & Thoughts', hint: 'e.g. Confused, Excited, Frustrated' },
      { key: 'duration', label: 'Duration', hint: 'e.g. 5 min, 1 day' },
    ]

    const filteredRows = rows.filter(r => fields.has(r.key) || r.key === 'touchpoints')

    filteredRows.forEach(row => {
      const rowH = (7.5 - rowY - 0.2) / filteredRows.length - 0.05

      // Row label
      slide.addShape('rect', {
        x: 0, y: rowY, w: startX, h: rowH,
        fill: { color: '0e0f1a' }, line: { color: BORDER, pt: 0 },
      })

      phases.forEach((_, idx) => {
        addPlaceholderBox(
          slide, idx === 0 ? row.label : '',
          startX + idx * colW, rowY, colW - 0.05, rowH, row.hint,
        )
      })
      rowY += rowH + 0.05
    })
  }

  pptx.writeFile({ fileName: 'UserJourney_Template.pptx' })
}

// ── Customer Journey Map ──────────────────────────────────────────────────────

export function generateCustomerJourneyMapPptx(selectedFieldIds: string[]): void {
  const fields = new Set(selectedFieldIds)
  const pptx = makePptx()

  const slide = pptx.addSlide()
  slide.background = { color: DARK_BG }
  addHeaderBar(slide, 'Customer Journey Map', 'Product: [Name] · Audience: [Target group]')

  const phases = ['Awareness', 'Consideration', 'Decision', 'Onboarding', 'Loyalty']
  const colW = (13.33 - 0.6) / phases.length
  const startX = 0.3
  let rowY = 1.15

  // Phase headers
  phases.forEach((ph, idx) => {
    slide.addShape('rect', {
      x: startX + idx * colW, y: rowY, w: colW - 0.05, h: 0.45,
      fill: { color: '1c1e32' }, line: { color: ACCENT, pt: 1 },
    })
    slide.addText(ph, {
      x: startX + idx * colW + 0.05, y: rowY, w: colW - 0.1, h: 0.45,
      fontSize: 10, bold: true, color: TEXT_PRIMARY, align: 'center', fontFace: 'Calibri',
    })
  })
  rowY += 0.5

  const rows: Array<{ key: string; label: string; hint: string }> = [
    { key: 'touchpoints', label: 'Touchpoints', hint: 'Where does the customer interact?' },
    { key: 'channels', label: 'Channels & Platforms', hint: 'e.g. Social, Email, App' },
    { key: 'emotions-thoughts', label: 'Emotions & Thoughts', hint: 'How does the customer feel?' },
    { key: 'pain-points', label: 'Pain Points', hint: 'What frustrates the customer?' },
    { key: 'stakeholder', label: 'Stakeholder & Persona', hint: 'Who is responsible?' },
    { key: 'duration', label: 'Duration', hint: 'e.g. 1 week, 1 month' },
  ]

  const filteredRows = rows.filter(r => fields.has(r.key) || r.key === 'touchpoints')
  filteredRows.forEach(row => {
    const rowH = Math.min(0.9, (7.5 - rowY - 0.2) / filteredRows.length - 0.05)
    phases.forEach((_, idx) => {
      addPlaceholderBox(
        slide, idx === 0 ? row.label : '',
        startX + idx * colW, rowY, colW - 0.05, rowH, row.hint,
      )
    })
    rowY += rowH + 0.05
  })

  pptx.writeFile({ fileName: 'CustomerJourneyMap_Template.pptx' })
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/exportPptx.ts
git commit -m "feat: add PPTX landscape template generator for persona/UJ/CJM"
```

---

### Task 3: Dispatch project-updated event from storage

**Files:**
- Modify: `lib/storage.ts`

- [ ] **Step 1: Add event dispatch to saveProject**

In `lib/storage.ts`, change:
```typescript
export async function saveProject(project: Project): Promise<void> {
  await localforage.setItem(`project:${project.id}`, project)
}
```
To:
```typescript
export async function saveProject(project: Project): Promise<void> {
  await localforage.setItem(`project:${project.id}`, project)
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('uxora:project-updated', { detail: { projectId: project.id } }))
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add lib/storage.ts
git commit -m "fix: dispatch uxora:project-updated event on saveProject for nav refresh"
```

---

### Task 4: Fix LeftNav – project name click, nav refresh, current phase

**Files:**
- Modify: `components/LeftNav.tsx`

- [ ] **Step 1: Apply three fixes to LeftNav**

Replace the current `LeftNav.tsx` with these changes:

1. **Remove router.push from project name click** – project name click should only expand/collapse the phase list, not navigate.

2. **Listen for `uxora:project-updated` event** – refresh project list when project data changes.

3. **Highlight and navigate to current phase** – use `project.currentPhase` to show which phase the user was last on; make it visually distinct from just "active".

Change the `useEffect` for project loading:
```typescript
useEffect(() => {
  function load() {
    listProjects().then(ps => setProjects(ps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
  }
  load()
  window.addEventListener('uxora:project-updated', load)
  return () => window.removeEventListener('uxora:project-updated', load)
}, [router.asPath])
```

Change project name button (line 89) from:
```typescript
onClick={() => { setOpenProjectId(p.id === openProjectId ? null : p.id); router.push(`/${p.id}/project-start`) }}
```
To:
```typescript
onClick={() => setOpenProjectId(p.id === openProjectId ? null : p.id)}
```

Add current phase indicator — in the phase button label section, after `isActive`, also check `openProject?.currentPhase === phase.id` to add a "continue" indicator:
```typescript
const isCurrent = openProject?.currentPhase === phase.id && !isDone
```

Show a small "▶ Continue" badge next to the current (non-done) phase label:
```typescript
<span className="text-sm font-medium leading-tight" style={{ color: isDone ? '#34d399' : isActive ? '#c4c0ff' : isLocked ? '#4a4f66' : '#a0a6bc' }}>
  {phase.label}
  {isCurrent && !isActive && (
    <span className="ml-1.5 text-xs px-1.5 py-0.5 rounded-md" style={{ background: 'rgba(108,99,255,0.2)', color: '#9d96ff', fontSize: 9 }}>
      Continue
    </span>
  )}
</span>
```

- [ ] **Step 2: Commit**

```bash
git add components/LeftNav.tsx
git commit -m "fix: LeftNav project name only expands, refreshes on project update, shows current phase"
```

---

### Task 5: Project Start – skip name step for existing projects

**Files:**
- Modify: `pages/[projectId]/project-start.tsx`

- [ ] **Step 1: Skip name step when project already has a name**

Find the `useEffect` that pre-fills the name (around line 919):
```typescript
useEffect(() => {
  if (project?.name) setProjectName(project.name)
}, [project?.name])
```

Change it to also advance the step:
```typescript
const stepInitialized = useRef(false)
useEffect(() => {
  if (!project || stepInitialized.current) return
  stepInitialized.current = true
  if (project.name) {
    setProjectName(project.name)
    setStep('choice')
  }
}, [project])
```

Also update the 'choice' screen to show the current project name in the heading so the user knows what project they're on:

Find the choice step heading (around line 1054–1056):
```typescript
<h1 className="text-2xl font-bold mb-1.5" style={{ color: '#e8eaf0' }}>How would you like to plan?</h1>
<p className="text-sm" style={{ color: '#8b91a8' }}>
  Choose between a personalised individual plan or a ready-made generic plan.
</p>
```

Change to:
```typescript
<h1 className="text-2xl font-bold mb-1.5" style={{ color: '#e8eaf0' }}>
  {project?.name ? `${project.name} — Project Setup` : 'How would you like to plan?'}
</h1>
<p className="text-sm" style={{ color: '#8b91a8' }}>
  Choose between a personalised individual plan or a ready-made generic plan.
</p>
```

- [ ] **Step 2: Commit**

```bash
git add pages/[projectId]/project-start.tsx
git commit -m "fix: skip project name step when project already has a name"
```

---

### Task 6: PhaseContent – support [ADAPTED_BANNER] marker

**Files:**
- Modify: `components/PhaseContent.tsx`
- Modify: `components/ChatMessage.tsx`

- [ ] **Step 1: Add banner marker to PhaseContent parse**

In `PhaseContent.tsx`, add a new block type `'adapted-banner'`:

In the `Block` interface:
```typescript
interface Block {
  type: 'heading' | 'bullet' | 'paragraph' | 'spacer' | 'divider' | 'adapted-banner'
  text?: string
}
```

In the `parse` function, add detection for `[ADAPTED_BANNER]`:
```typescript
if (line.trim() === '[ADAPTED_BANNER]') {
  blocks.push({ type: 'adapted-banner' })
  continue
}
```

In the render section, add the banner rendering:
```typescript
if (block.type === 'adapted-banner') {
  return (
    <div
      key={i}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl mb-4 mt-3 text-sm"
      style={{
        background: 'rgba(108,99,255,0.10)',
        border: '1px solid rgba(108,99,255,0.25)',
        color: 'var(--color-accent)',
      }}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z"
          stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="rgba(108,99,255,0.3)" />
      </svg>
      <span>Adapted to your previous inputs and results</span>
    </div>
  )
}
```

- [ ] **Step 2: Update define.tsx initial message to use marker**

In `pages/[projectId]/define.tsx`, find the `replaceEntries` call in the `useEffect` (around line 230):

Change the initial entry from using `isAdapted: true` at the top to embedding `[ADAPTED_BANNER]` right before "Recommended methods":

```typescript
replaceEntries([
  {
    role: 'assistant',
    heading: '🎯 Define',
    // isAdapted removed — banner is now placed inline above methods
    content: `Once you've gathered all the relevant information, your goals should be clearly defined. This will help you later to place features more effectively within the product. It ensures that your product delivers real value and that features can be prioritised around genuine user needs.

**🎯 Outcomes**
• User stories maintain user context
• Identify problems
• Understand cost and risk factors
• Identify opportunities

[ADAPTED_BANNER]

**⭐ Recommended methods**
• Persona
• Problem Statement
• Plan
• User Story
• Job-to-be-done
• Storyboard
• Customer Journey Map
• Empathy Map

Do you want me to go into specific methods? No problem, I am happy to help you use methods purposefully and implement them.`,
    learnMoreActions: ['Persona', 'Problem Statement', 'POV Statement', 'User Story', 'Job-to-be-done', 'Storyboard', 'Customer Journey Map', 'Empathy Map', 'Affinity Map'],
    actions: ['Create persona template', 'Generate user stories', 'Generate problem statements', 'Complete Define'],
  },
]).catch(console.error)
```

- [ ] **Step 3: Remove AdaptedBanner import/usage from ChatMessage for define entries that no longer need it**

The `ChatMessage.tsx` still renders `<AdaptedBanner />` when `entry.isAdapted` is true. This is fine — keep it for other phases (e.g. Understand). The define initial entry no longer sets `isAdapted: true` so the banner won't appear there. No change needed to ChatMessage.

- [ ] **Step 4: Commit**

```bash
git add components/PhaseContent.tsx pages/[projectId]/define.tsx
git commit -m "fix: move Define adapted banner to above Recommended methods using inline marker"
```

---

### Task 7: Fix Persona template – checkboxes + PPTX

**Files:**
- Modify: `pages/[projectId]/define.tsx`

- [ ] **Step 1: Add checkboxList to the "Create persona template" entry**

Find the `action === 'Create persona template'` block (around line 368) and change the entry to show checkboxes:

```typescript
} else if (action === 'Create persona template') {
  setTemplateType('personas')
  setSelectedFields(getDefaultSelectedFields(PERSONA_FIELDS))
  await addEntry({
    role: 'assistant',
    heading: '👤 Create Persona Template',
    content: `A persona is a fictional representation of a user group, built from real research. Select the fields to include in your template:

💡 **Tip:** Name your persona with a memorable name that reflects their role, e.g. "Emily Strawberry".

If you want, I can also create pre-filled personas based on your research and interviews.`,
    checkboxList: PERSONA_FIELDS,
    checkboxAction: 'Generate template',
    actions: ['Fill template with your information'],
  })
```

- [ ] **Step 2: Hook PPTX generation into handleGenerateTemplate**

At the top of `define.tsx`, add the import:
```typescript
import { generatePersonaPptx, generateUserJourneyPptx, generateCustomerJourneyMapPptx } from '../../lib/exportPptx'
```

In `handleGenerateTemplate`, replace the persona API call with PPTX generation:
```typescript
async function handleGenerateTemplate(selectedIds: string[]) {
  const fields = selectedIds.length > 0 ? selectedIds : selectedFields
  setSelectedFields(fields)
  await addEntry({ role: 'user', content: 'Generate template' })

  if (templateType === 'personas') {
    generatePersonaPptx(fields)
    await addEntry({
      role: 'assistant',
      heading: '👤 Persona Template downloaded',
      content: `Your persona template has been downloaded as **Persona_Template.pptx** (landscape format).\n\nOpen it in PowerPoint, Keynote, or Google Slides to fill in the persona details. Each slide represents one persona — add your own photo and content.`,
      actions: getNextActions('personas'),
    })
  } else if (templateType === 'user-journeys') {
    generateUserJourneyPptx(fields)
    await addEntry({
      role: 'assistant',
      heading: '🗺️ User Journey Template downloaded',
      content: `Your user journey template has been downloaded as **UserJourney_Template.pptx** (landscape format).\n\nEach slide represents one user journey. Fill in the phases, touchpoints, and emotions for each column.`,
      actions: getNextActions('user-journeys'),
    })
  } else if (templateType === 'customer-journey-maps') {
    generateCustomerJourneyMapPptx(fields)
    await addEntry({
      role: 'assistant',
      heading: '🧭 Customer Journey Map Template downloaded',
      content: `Your customer journey map template has been downloaded as **CustomerJourneyMap_Template.pptx** (landscape format).\n\nFill in each phase column with the relevant touchpoints, emotions, pain points, and stakeholder information.`,
      actions: getNextActions('customer-journey-maps'),
    })
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add pages/[projectId]/define.tsx
git commit -m "feat: persona template shows field checkboxes and downloads as PPTX"
```

---

### Task 8: Fix User Journey template – show checkboxes, not personas

**Files:**
- Modify: `pages/[projectId]/define.tsx`

- [ ] **Step 1: Update "Create User Journey template" to show field checkboxes**

Find the `action === 'Create User Journey template'` block (around line 391) and update:

```typescript
} else if (action === 'Create User Journey template') {
  setTemplateType('user-journeys')
  setSelectedFields(getDefaultSelectedFields(USER_JOURNEY_FIELDS))
  await addEntry({
    role: 'assistant',
    heading: '🗺️ Create User Journey Template',
    content: `A user journey shows the steps a user takes to achieve a goal — including what they do, think, and feel at each stage.\n\nSelect the fields to include in your template:`,
    checkboxList: USER_JOURNEY_FIELDS,
    checkboxAction: 'Generate template',
    actions: ['Fill template with your information'],
  })
```

- [ ] **Step 2: Update "Create Customer Journey Map template" similarly**

Find the `action === 'Create Customer Journey Map template'` block (around line 406):

```typescript
} else if (action === 'Create Customer Journey Map template') {
  setTemplateType('customer-journey-maps')
  setSelectedFields(getDefaultSelectedFields(CUSTOMER_JOURNEY_FIELDS))
  await addEntry({
    role: 'assistant',
    heading: '🧭 Create Customer Journey Map Template',
    content: `A customer journey map shows the end-to-end experience from first awareness to long-term loyalty.\n\nSelect the fields to include in your template:`,
    checkboxList: CUSTOMER_JOURNEY_FIELDS,
    checkboxAction: 'Generate template',
    actions: ['Fill template with your information'],
  })
```

- [ ] **Step 3: Commit**

```bash
git add pages/[projectId]/define.tsx
git commit -m "fix: User Journey and CJM template show field checkboxes before generating PPTX"
```

---

### Task 9: Add persona photos to AI-generated personas (Fill template with info)

**Files:**
- Modify: `pages/api/define.ts`

- [ ] **Step 1: Update personas prompt to include image placeholder**

In `TYPE_INSTRUCTIONS`, update the `personas` entry:

```typescript
personas: `Generate 2-3 realistic personas based on the research context and selectedFields.
Each persona MUST include a placeholder image block: use a <div> styled as a photo placeholder with a person silhouette SVG, gray background, and a note "Add photo here".
The content must use persona sections such as Name, Basic Data, Goals, Pain Points, Motivations, Behaviours, Quote.
The htmlContent must be a full printable dark-theme HTML document with persona cards laid out in a grid.
Each persona card must begin with a square image placeholder (150x150px) containing a centered SVG person silhouette.
Do not include documents for this type.`,
```

Also update `SYSTEM_PROMPT` to include example persona image placeholder HTML:

```typescript
const SYSTEM_PROMPT = `You are UXORA, an expert UX strategist and design thinking coach.
Return raw JSON only with no markdown code fences.
Use this exact schema:
{
  "heading": "string",
  "content": "PhaseContent markdown with headings written as **Title** on their own line and bullets starting with • ",
  "htmlContent": "Complete printable HTML document in dark theme. Use background #0e0f1a, text #e8eaf0, accent #6c63ff. For personas, include a photo placeholder: <div style='width:120px;height:120px;background:#1a1d2e;border-radius:12px;display:flex;align-items:center;justify-content:center;border:1.5px dashed #6c63ff'><svg width=48 height=48 viewBox='0 0 24 24' fill='none'><circle cx='12' cy='8' r='4' stroke='#6c63ff' strokeWidth='1.5'/><path d='M4 20c0-4 3.6-7 8-7s8 3 8 7' stroke='#6c63ff' strokeWidth='1.5'/></svg></div>",
  "documents": [
    { "filename": "Example.pdf", "htmlContent": "Complete printable HTML document" }
  ]
}
Only include documents when the request type asks for them.
Never wrap the JSON in markdown.
Ensure htmlContent and every document htmlContent are complete HTML documents with <!DOCTYPE html>.`
```

- [ ] **Step 2: Commit**

```bash
git add pages/api/define.ts
git commit -m "feat: add persona photo placeholder to AI-generated personas"
```

---

### Task 10: User Stories / Problem Statements – check existing context

**Files:**
- Modify: `pages/[projectId]/define.tsx`

- [ ] **Step 1: Add helper to check if substantial context exists**

At the top of the `DefinePage` function (after `projectContext` useMemo), add:

```typescript
const hasSubstantialContext = useMemo(() => {
  const researchLen = (project?.researchResults?.research?.length ?? 0) +
    (project?.researchResults?.competitors?.length ?? 0)
  const outcomeEntries = entries.filter(e => e.isOutcome && e.content.length > 50)
  return researchLen > 200 || outcomeEntries.length >= 1
}, [entries, project?.researchResults])
```

- [ ] **Step 2: Update "Generate user stories" action to check context**

Replace:
```typescript
} else if (action === 'Generate user stories') {
  setPendingAction('user-stories')
  await addEntry({
    role: 'assistant',
    heading: '📖 Generate User Stories',
    content: `Let's start! 🏁
...
2. Add user groups to your information to get tailored user stories.`,
    actions: [],
  })
```

With:
```typescript
} else if (action === 'Generate user stories') {
  if (hasSubstantialContext) {
    // Enough context exists — offer to generate from collected input
    setPendingAction('user-stories')
    await addEntry({
      role: 'assistant',
      heading: '📖 Generate User Stories',
      content: `I can see you already have research and insights from this project. I can generate user stories based on the collected input right away.\n\n**Generate from existing input?**\nYour current context includes research findings, personas, and other project insights.\n\nOr you can add more information below — just type additional context, user groups, or paste interview notes into the chat.`,
      actions: ['Generate from existing input'],
    })
  } else {
    setPendingAction('user-stories')
    await addEntry({
      role: 'assistant',
      heading: '📖 Generate User Stories',
      content: `Let's start! 🏁\n\nUser stories are a precise description of a feature from a user's perspective. They help you highlight the added value of features, ensuring your product provides real benefits for your users.\n\n**Bring your product to the next level**\n1. Upload results from your surveys and interviews here, or describe processes in bullet points.\n   Use graphic representations like user journeys or Customer Journey Maps for the best results.\n2. Add user groups to your information to get tailored user stories.`,
      actions: [],
    })
  }
```

- [ ] **Step 3: Handle "Generate from existing input" action**

In `handleAction`, add before the `else` fallback:
```typescript
} else if (action === 'Generate from existing input') {
  // Generate directly from projectContext (which already includes all prior entries and research)
  await callDefineAPI(pendingAction ?? 'user-stories', 'Generate from all collected project context and research results', [], selectedFields)
  setPendingAction(null)
```

- [ ] **Step 4: Apply the same pattern to "Generate problem statements"**

Replace:
```typescript
} else if (action === 'Generate problem statements') {
  setPendingAction('problem-statements')
  await addEntry({
    role: 'assistant',
    heading: '❗ Generate Problem Statements',
    content: `Let's go! 🏁
...`,
    actions: [],
  })
```

With:
```typescript
} else if (action === 'Generate problem statements') {
  if (hasSubstantialContext) {
    setPendingAction('problem-statements')
    await addEntry({
      role: 'assistant',
      heading: '❗ Generate Problem Statements',
      content: `I can see you already have research insights and personas. I can generate problem statements based on the collected project input right away.\n\n**Generate from existing input?**\nOr type additional context below to refine the problem statements.`,
      actions: ['Generate from existing input'],
    })
  } else {
    setPendingAction('problem-statements')
    await addEntry({
      role: 'assistant',
      heading: '❗ Generate Problem Statements',
      content: `Let's go! 🏁\n\nProblem statements help you to design your product more purposefully. To do this for your product, I need more information from your research and interviews.\n\n2. Take your problem statement to the next level: add the biggest pain points or user groups.\n3. Add formatted user stories to get the best result.\n4. Better: Use problem statements or personas as a base for your user stories or tickets.`,
      actions: [],
    })
  }
```

- [ ] **Step 5: Commit**

```bash
git add pages/[projectId]/define.tsx
git commit -m "feat: user stories/problem statements detect existing context and offer to generate from it"
```

---

### Task 11: Fix Complete Define – summary display and Start Ideation

**Files:**
- Modify: `pages/[projectId]/define.tsx`

- [ ] **Step 1: Verify "Complete Define" view switch works; add explicit CONTENT_VERSION_DATE bump**

The core completion flow works: `setView('summary')` + `completePhase()`. The issue is the view sometimes appears empty.

Change `CONTENT_VERSION_DATE` to current date to force re-init for stale sessions:
```typescript
const CONTENT_VERSION_DATE = '2026-06-04T00:00:00.000Z'
```

- [ ] **Step 2: Ensure the summary view shows even if no artifacts**

In the summary view render (around line 506), the current check `summaryArtifacts.length > 0` hides artifacts if none were generated. Add a fallback message:

Find the artifacts section in summary view:
```typescript
{summaryArtifacts.length > 0 && (
  <div className="mb-6">
    <h3 ...>📎 Created in this phase</h3>
```

Change to always render the section but show a placeholder when empty:
```typescript
<div className="mb-6">
  <h3 className="text-sm font-bold mb-3" style={{ color: '#e8eaf0' }}>📎 Created in this phase</h3>
  {summaryArtifacts.length > 0 ? (
    <div className="flex flex-col gap-2">
      {summaryArtifacts.map(art => ( ... ))}
    </div>
  ) : (
    <p className="text-sm" style={{ color: '#5a5f78' }}>
      No files were generated in this phase. You can download templates from the conversation above.
    </p>
  )}
</div>
```

- [ ] **Step 3: Ensure the complete phase effect fires on the STALE version issue**

The `useEffect` checks `entries.every(e => e.createdAt < CONTENT_VERSION_DATE)` for stale detection. Since we bumped the date, old entries will be replaced. But for done phases, the summary view is set via:

```typescript
const phase = project?.phases.find(p => p.id === 'define')
if (phase?.status === 'done') {
  setView('summary')
  return
}
```

This is correct. No change needed here.

- [ ] **Step 4: Make "Complete Define" action button visible in all assistant entries**

Currently "Complete Define" only appears in specific entries. Add it to the main initial entry — it's already there. Verify it propagates through `getNextActions` chain:

- `getNextActions('problem-statements')` returns `['Complete Define']` ✓
- `getNextActions('user-stories')` returns `['Generate problem statements', 'Complete Define']` ✓

No change needed here.

- [ ] **Step 5: Commit**

```bash
git add pages/[projectId]/define.tsx
git commit -m "fix: define phase summary always shown after completion, with fallback when no artifacts"
```

---

### Task 12: Understand Phase – summary at top, Start Define button

**Files:**
- Modify: `pages/[projectId]/understand.tsx`

- [ ] **Step 1: Show completion summary card at the TOP when phase is done**

In `understand.tsx`, find the render section at the bottom. Currently:
```typescript
return (
  <PhaseLayout ...>
    {entries.map(e => (...))}
    {thinking && <ThinkingDots />}
    {phaseDone && summaryArtifacts.length > 0 && (
      <div className="mt-8 ...">...</div>
    )}
  </PhaseLayout>
)
```

Change to render the summary FIRST when `phaseDone`:
```typescript
return (
  <PhaseLayout ...>
    {/* ── Completion summary — shown at TOP when phase is done ── */}
    {phaseDone && (
      <div
        className="rounded-2xl p-7 mb-8"
        style={{ background: 'var(--color-surface)', border: '1.5px solid rgba(52,211,153,0.35)' }}
      >
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}>
          ✅
        </div>
        <h2 className="text-xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
          🔍 Understand — complete
        </h2>
        <p className="text-sm leading-relaxed mb-5" style={{ color: '#a0a6bc' }}>
          You now know the future user and their current natural environment. All open questions are clarified and you can describe your future users in your own words.
        </p>

        {/* CTA buttons */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <button
            onClick={() => {
              const phaseOrder = [
                { id: 'define', label: 'Define' },
                { id: 'ideation', label: 'Ideation' },
              ] as const
              const next = phaseOrder.find(p => project?.phases.some(ph => ph.id === p.id))
              completePhase((next?.id ?? 'define') as import('../../types/project').PhaseId)
            }}
            className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
            style={{ background: 'var(--color-accent)', color: '#fff', minWidth: 160 }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
          >
            {(() => {
              const phaseOrder = [
                { id: 'define', label: 'Define' },
                { id: 'ideation', label: 'Ideation' },
              ] as const
              const next = phaseOrder.find(p => project?.phases.some(ph => ph.id === p.id))
              return `Start ${next?.label ?? 'Define'} Phase →`
            })()}
          </button>
        </div>

        {/* Artifacts */}
        {summaryArtifacts.length > 0 && (
          <div>
            <h3 className="text-sm font-bold mb-3" style={{ color: '#e8eaf0' }}>📎 Created in this phase</h3>
            <div className="flex flex-col gap-2">
              {summaryArtifacts.map(art => (
                <button
                  key={art.filename}
                  onClick={art.onDownload}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors w-full"
                  style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                >
                  <span className="text-xl">📄</span>
                  <div className="text-left flex-1">
                    <p className="font-medium" style={{ color: '#e8eaf0' }}>{art.filename}</p>
                    <p className="text-xs" style={{ color: '#8b91a8' }}>{art.label}</p>
                  </div>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="flex-shrink-0">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )}

    <p className="text-xs font-medium mb-4" style={{ color: '#5a5f78' }}>
      {phaseDone ? '↓ Conversation history' : ''}
    </p>

    {entries.map(e => (
      <ChatMessage key={e.id} entry={e} onAction={handleAction} onDownloadReport={handleDownloadReport} />
    ))}
    {thinking && <ThinkingDots />}
  </PhaseLayout>
)
```

Remove the OLD bottom summary block (the `phaseDone && summaryArtifacts.length > 0 &&` block at the bottom).

- [ ] **Step 2: Commit**

```bash
git add pages/[projectId]/understand.tsx
git commit -m "fix: Understand phase shows completion summary at top with Start Define button"
```

---

### Task 13: Final verification

- [ ] **Step 1: Start the dev server and verify all fixes**

```bash
npm run dev
```

Open `http://localhost:3000` and test:
1. ✅ Clicking project name in nav expands phases without navigating
2. ✅ Phases appear in nav immediately after completion (without route change)
3. ✅ Opening an existing project skips the name step
4. ✅ Define phase adapted banner appears above Recommended methods
5. ✅ Persona template shows checkboxes; downloads as PPTX
6. ✅ User Journey template shows checkboxes; downloads as PPTX
7. ✅ Customer Journey Map template shows checkboxes; downloads as PPTX
8. ✅ User Stories/Problem Statements offer to use existing context
9. ✅ Complete Define shows summary; Start Ideation button works
10. ✅ Reopening completed Define shows summary at top
11. ✅ Understand phase shows completion summary at top with Start Define button

- [ ] **Step 2: Final commit**

```bash
git add -A
git commit -m "chore: verify all phase navigation and template fixes complete"
```
