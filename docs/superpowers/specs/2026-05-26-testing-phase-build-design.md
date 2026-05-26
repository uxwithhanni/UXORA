# Testing Phase — Full Build Design

**Date:** 2026-05-26  
**Status:** Approved  

---

## Problem

`testing.tsx` has a basic skeleton with static text responses and no AI integration, no questionnaire builder, no standardized questionnaire selection, and no PDF download. This spec defines the full Testing phase matching UXORA.md.

---

## Scope

- Enhance `testing.tsx` with full flows: standardized questionnaire selection, building-block questionnaire generator (with PDF), AI freetext
- Add `UsabilityQuestionnaire` component (checkbox-based builder)
- Add `showUsabilityQuestionnaire?: boolean` to `ChatEntry` type
- Add `buildUsabilityQuestionnaireHtml()` to generate printable HTML
- Wire all actions through `askAI()` for unrecognized input

Out of scope: new API routes (use existing `/api/chat`), auth, library.

---

## User Flows

### Flow 1: Select standardized questionnaire
`Select Standardized Questionnaire` action → entry with:
- Intro: what standardized questionnaires are and when to use them
- Cards for: **SUS** (10 items, gold standard), **UMUX** (4 items, SUS alternative), **NPS** (1 item, loyalty), **UEQ** (26 items, UX quality), **AttrakDiff** (28 items, pragmatic + hedonic)
- Each card: name, item count, "best for" sentence
- Actions: `['Learn more about SUS', 'Learn more about UMUX', 'Learn more about NPS', 'Learn more about UEQ', 'Learn more about AttrakDiff', 'Generate Questionnaire', 'Moderate Usability Testing']`

`Learn more about <X>` → `askAI()` explains in detail (AI response).

### Flow 2: Generate questionnaire (building blocks)
`Generate Questionnaire` action → entry with `showUsabilityQuestionnaire: true` renders `UsabilityQuestionnaire` component.

**Building blocks (checkboxes, pre-selected sensible defaults):**
| Block | Default | Description |
|---|---|---|
| Pre-test questions | ✅ | Background, usage frequency |
| Task scenarios | ✅ | Describe product tasks for participants |
| Think-aloud prompt | ✅ | Instruction to think aloud |
| Post-task rating | ✅ | 1–7 difficulty scale per task |
| SUS scale | ✅ | 10 standard usability items |
| NPS question | ☐ | Net Promoter Score |
| Open feedback | ✅ | What did you like / dislike / change |
| Observation notes | ☐ | Empty section for moderator notes |

Plus: **Standardized questionnaire recommendation** shown below the checkboxes — a brief AI-generated suggestion based on project type (static text: "Based on your project, we recommend including the **SUS scale** for a quick, validated usability score.").

"Generate Questionnaire" button → `onAction('__usabilitySubmit__:' + JSON.stringify(selectedBlocks))`

### Flow 3: Generated questionnaire entry
`handleAction` detects `action.startsWith('__usabilitySubmit__:')`:
1. Adds user entry: "Generated usability test questionnaire"
2. Builds questionnaire HTML from selected blocks using `buildUsabilityQuestionnaireHtml(blocks)`
3. Adds assistant entry with:
   - `heading: '📋 Usability Test Questionnaire'`
   - `content`: confirmation text with tips
   - `researchContent`: printable HTML
   - `researchLabel`: `'Usability_Questionnaire.pdf'`
   - `isOutcome: true`
   - `actions: ['Moderate Usability Testing', 'Evaluate Usability Testing', 'Generate Questionnaire']`

The last action `'Generate Questionnaire'` lets the user repeat with different blocks.

### Flow 4: AI freetext
All unrecognized actions → `askAI(content)` with project context.

---

## Components

### `components/UsabilityQuestionnaire.tsx` (new)

```
Props:
  onSubmit: (blocks: UsabilityBlocks) => void
  onSkip: () => void

State:
  blocks: UsabilityBlocks (record of block name → boolean, initialized with defaults)

Renders:
  - Section heading "Select questionnaire sections"
  - Checkbox list (one per block, label + description)
  - Recommendation note (static text)
  - "Generate Questionnaire" button + "Skip" link
```

### `UsabilityBlocks` type (in `types/project.ts`)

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

### `ChatEntry` type addition (in `types/project.ts`)

```ts
showUsabilityQuestionnaire?: boolean
```

### `ChatMessage.tsx` addition

In the assistant bubble render, alongside the `showConceptQuestionnaire` check, add:
```tsx
{entry.showUsabilityQuestionnaire ? (
  <UsabilityQuestionnaire
    onSubmit={(blocks) => onAction(`__usabilitySubmit__:${JSON.stringify(blocks)}`)}
    onSkip={() => onAction('Moderate Usability Testing')}
  />
) : ...}
```

---

## `buildUsabilityQuestionnaireHtml(blocks, projectName)` function

Lives in `testing.tsx` (not shared — only used there). Builds a full printable HTML string from selected blocks.

**Block → HTML section mapping:**

| Block | Content |
|---|---|
| `preTesting` | "Pre-Test Questions" section: background, role, usage frequency (3 questions) |
| `taskScenarios` | "Task Scenarios" section: placeholder for 3 tasks with instruction text |
| `thinkAloud` | "Think-Aloud Instruction" section: standard intro paragraph |
| `postTaskRating` | "Post-Task Rating" section: 1–7 difficulty rating per task (Single Ease Question) |
| `sus` | "System Usability Scale (SUS)" section: all 10 standard SUS items, 1–5 scale |
| `nps` | "Net Promoter Score" section: "How likely are you to recommend…?" 0–10 scale |
| `openFeedback` | "Open Feedback" section: 3 open questions |
| `observationNotes` | "Moderator Observation Notes" section: blank ruled lines |

HTML wrapper: full document with print-optimized CSS (same style as existing `buildConceptSheetHtml`).

---

## `testing.tsx` changes

### New constants
```ts
const DEFAULT_TESTING_ACTIONS = ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase']
```

### New imports
```ts
import { readApiError } from '../../lib/apiError'
import type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'
import type { UsabilityBlocks } from '../../types/project'
import UsabilityQuestionnaire from '../../components/UsabilityQuestionnaire'
```

### `projectContext` memo
```ts
const projectContext = useMemo(() => [
  project?.name ? `Project: ${project.name}` : '',
  project?.researchResults?.research ? `Research: ${project.researchResults.research.slice(0, 400)}` : '',
  ...entries.slice(-8).map(e => `${e.role === 'user' ? 'User' : 'Assistant'}: ${e.heading ? `${e.heading}\n` : ''}${e.content}`),
].filter(Boolean).join('\n\n'), [entries, project])
```

### `askAI(userText)` function
Identical to `ideation.tsx` pattern — calls `/api/chat` with `phase: 'testing'`, adds result with `isOutcome: true`.

### Enhanced `handleAction`

```
'__usabilitySubmit__:...' → parse blocks, add user entry, add questionnaire entry with PDF
'__repeat__' / 'Repeat' → setView('chat')
'Create Prototype' → static entry (keep existing content)
'Prepare Usability Testing' → enhanced static entry (keep existing + add isOutcome: true)
'Select Standardized Questionnaire' → new standardized questionnaire intro entry
'Learn more about SUS/UMUX/NPS/UEQ/AttrakDiff' → askAI()
'Generate Questionnaire' → entry with showUsabilityQuestionnaire: true
'Moderate Usability Testing' → enhanced static entry with isOutcome: true
'Evaluate Usability Testing' → enhanced static entry with isOutcome: true
'Complete Phase' / 'Complete Development Process' → setView('summary') + completePhase()
everything else → askAI(content)
```

---

## Files Changed

| File | Change |
|---|---|
| `types/project.ts` | Add `UsabilityBlocks` interface; add `showUsabilityQuestionnaire?: boolean` to `ChatEntry` |
| `components/UsabilityQuestionnaire.tsx` | **New** — building block checkbox UI |
| `components/ChatMessage.tsx` | Render `UsabilityQuestionnaire` when `showUsabilityQuestionnaire: true` |
| `pages/[projectId]/testing.tsx` | Full replacement with enhanced flows, `buildUsabilityQuestionnaireHtml`, `askAI`, `projectContext` |

---

## HTML structure for `buildUsabilityQuestionnaireHtml`

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    /* print-optimized, same font stack as buildConceptSheetHtml */
    body { font-family: system-ui, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px; color: #1a1a2e; }
    h1 { font-size: 22px; border-bottom: 2px solid #34d399; padding-bottom: 8px; }
    h2 { font-size: 16px; margin-top: 28px; color: #1a1a2e; }
    .question { margin: 8px 0; padding-left: 16px; }
    .scale { display: flex; gap: 8px; margin: 4px 0 4px 16px; }
    .note-line { border-bottom: 1px solid #ccc; height: 24px; margin: 6px 0; }
    footer { margin-top: 40px; font-size: 11px; color: #888; border-top: 1px solid #eee; padding-top: 8px; }
  </style>
</head>
<body>
  <h1>Usability Test Questionnaire</h1>
  <p>Project: {projectName} · Generated by UXORA · {date}</p>
  [sections based on selected blocks]
  <footer>Generated by UXORA — AI-powered design thinking coach.</footer>
</body>
</html>
```

---

## Edge Cases

- User generates questionnaire with no blocks selected: "Generate" button disabled when 0 blocks selected
- `researchContent` → enables PDF download button in `ChatMessage` (existing mechanism)
- Re-generating: `'Generate Questionnaire'` action works after a previous generation (no state to clear)
- Skip on questionnaire builder → goes directly to `'Moderate Usability Testing'`
