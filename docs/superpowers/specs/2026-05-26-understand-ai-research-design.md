# Design: AI-Powered Research & Competitor Analysis — Understand Phase

**Date:** 2026-05-26  
**Status:** Approved  
**Scope:** Understand phase — Research and Competitor Analysis flows only

---

## 1. Overview

Replace the static "manual guide" fallback in the Understand phase's **Start Research** and **Competitor Analysis** flows with a live AI-generated report.

The AI:
1. Uses project context (name, problem, audience) automatically
2. Asks a clarifying question if the context is insufficient
3. Generates a structured markdown report
4. Saves the report to the project and cross-injects it into all future AI calls across every phase

---

## 2. Data Model

### `types/project.ts`

Add a new optional field to the `Project` type:

```ts
researchResults?: {
  research?: string      // Full markdown research report
  competitors?: string   // Full markdown competitor analysis report
  updatedAt?: string     // ISO 8601 timestamp of last update
}
```

### Storage

- Stored in the project JSON file (`data/projects/<id>.json`) via the existing `storage.ts` pattern
- New helper: `saveResearchResults(projectId, results)` in `lib/storage.ts`

---

## 3. API Endpoints

### New: `PUT /api/project/[id]/research-results`

Saves or replaces the research results for a project.

**Request body:**
```json
{
  "research": "...",       // optional — only provided field is updated
  "competitors": "..."     // optional
}
```

**Behaviour:**
- Merges with existing `researchResults` (partial update — sending only `research` does not clear `competitors`)
- Updates `updatedAt` to `new Date().toISOString()`
- Returns `{ ok: true }`

### Updated: `/api/research` and `/api/competitive-analysis`

Both endpoints gain a new optional `projectId` field in the request body.

Flow:
1. If `projectId` is present, load the project
2. Extract `name`, `description`, `targetAudience` (or equivalent fields) from the project
3. Assess whether the extracted context is sufficient (each field ≥ 20 chars, or all three present and non-empty)
4. If **sufficient**: generate the report immediately
5. If **insufficient**: return `{ needsMoreContext: true, missingFields: [...] }` — the frontend handles the follow-up question

After a successful report generation, the frontend calls `PUT /api/project/[id]/research-results` to persist the result.

---

## 4. Cross-Phase Context Injection

All AI API handlers (`/api/chat`, `/api/research`, `/api/competitive-analysis`, `/api/define`, and future ones) are updated to:

1. Accept an optional `projectId` field in the request body
2. If present, load `project.researchResults`
3. Prepend any available reports to the system prompt:

```
[Project Research Context — for background only, do not summarise]
<research report>

[Competitor Analysis Context — for background only, do not summarise]
<competitor report>
```

This is **additive** — handlers that already have a system prompt append the context block before the main instruction. Handlers that do not have a project ID behave exactly as before (no change to existing behaviour).

---

## 5. Understand Phase Chat Flow

### Start Research

1. User clicks **"Start Research"** button
2. `handleAction('Start Research')` calls `POST /api/research` with `{ projectId, checkContext: true }`
3. **Sufficient context path:**
   - Add user entry: `"Start research"`
   - Add assistant entry with `loadingSpinner: true` (new entry type — see §6)
   - Stream/await AI response
   - Replace loading entry with the report entry (role: assistant, `reportType: 'research'`, content: markdown)
   - Call `PUT /api/project/[id]/research-results` with `{ research: content }`
4. **Insufficient context path:**
   - Add assistant entry: `"Before I start, could you tell me more about [missing field]? [text input]"`
   - User responds via chat input
   - Retry with augmented context

### Competitor Analysis

Same flow as Research but:
- Endpoint: `POST /api/competitive-analysis`
- Saves to `researchResults.competitors`

### Re-running research

If `researchResults.research` already exists when "Start Research" is clicked:
- Show a confirmation message: *"You already have a research report. Starting a new one will replace it."*
- Actions: `["Run new research", "Keep existing"]`
- On "Run new research": proceed with the normal flow; show "Research updated" notice on the new report entry

---

## 6. New ChatEntry Types

### `loadingSpinner` entry

```ts
loadingSpinner?: boolean   // shows an animated spinner while AI is generating
```

Displayed in `ChatMessage` as an animated dots or spinner inside an assistant bubble. Auto-replaced when the real content arrives.

### `reportType` entry field

```ts
reportType?: 'research' | 'competitors'   // triggers PDF download button rendering
```

When present, `ChatMessage` renders a **"Download as PDF"** button at the bottom of the message using the existing iframe + `window.print()` pattern already used in `kick-off.tsx` and `understand.tsx`.

---

## 7. PDF Download

Uses the **existing iframe print pattern** (already in `kick-off.tsx`, `design.tsx`, `understand.tsx`):

1. Create a hidden `<iframe>`
2. Write styled HTML into `iframe.contentDocument`
3. Call `iframe.contentWindow.print()`
4. Remove iframe after print dialog closes

The HTML written to the iframe includes:
- A print stylesheet matching the app's dark theme colours
- The report title (e.g., "Research Report — [Project Name]")
- The full markdown rendered as HTML (use existing `renderMarkdown` or similar utility)
- Date/timestamp in the footer

---

## 8. Components

### `ChatMessage.tsx` changes

- Add `loadingSpinner` rendering: three animated dots inside an assistant bubble
- Add `reportType` check: if entry has `reportType`, show "Download as PDF" button after content
- The PDF button calls a `onDownloadReport(entry)` prop passed down from the phase page

### No new component files needed

The changes are localised to:
- `types/project.ts`
- `lib/storage.ts`
- `pages/api/research.ts`
- `pages/api/competitive-analysis.ts`
- `pages/api/chat.ts`
- `pages/api/define.ts`
- `pages/api/project/[id]/research-results.ts` (new)
- `pages/[projectId]/understand.tsx`
- `components/ChatMessage.tsx`

---

## 9. Error Handling

| Scenario | Behaviour |
|---|---|
| AI call fails | Replace loading entry with error message: "Research failed — please try again." with a "Retry" action button |
| Project not found | API returns 404; frontend shows inline error |
| opencode server not running | `getAIClient()` auto-starts it; if still fails after retry, error message in chat |
| Re-run research with existing report | Confirmation step before replacing |
| PDF print cancelled | No state change (browser handles the cancel) |

---

## 10. Out of Scope (Not in this spec)

- Interview question AI generation (separate future spec)
- Interview analysis (separate future spec)
- Free-text AI chat in Understand phase (separate future spec)
- Persisting the AI conversation history (each report is a one-shot generation)
- Streaming the AI response word-by-word (full response shown at once)
