# Ideation Phase — AI Integration Design

**Date:** 2026-05-26  
**Status:** Approved  

---

## Problem

The Ideation phase (`pages/[projectId]/ideation.tsx`) has complete static method descriptions and flow routing, but freetext user input returns a static generic response rather than calling the AI. The Design phase already has the correct pattern (`askAI()` → `/api/chat`). This spec brings Ideation to the same level.

---

## Scope

- Add AI integration to `ideation.tsx` (freetext and unrecognised actions → live AI)
- Verify Design phase routes for "Generate designs", "Get design proposals", "Create inspiration list" work correctly (read-only check; only fix if broken)

Out of scope: UI layout changes, new chat entry types, changes to static method descriptions.

---

## Architecture

### `projectContext` memo

Build a string passed to `/api/chat` as `projectContext`:

```
Project: <name>
Research: <researchResults.research if present>
Competitors: <researchResults.competitors if present>
[recent entries — last 8, same pattern as design.tsx]
```

This gives the AI awareness of what was discovered in Understand and Define.

### `askAI(userText: string)` function

Identical pattern to `design.tsx`:
1. Set `thinking = true`
2. Build `history` from `entries.slice(-12)` + `{ role: 'user', content: userText }`
3. `POST /api/chat` with `{ messages: history, phase: 'ideation', phaseLabel: 'Ideation', projectContext }`
4. On success: `addEntry` with AI response (`heading`, `content`, `actions`)
5. On error: `addEntry` with error message + default actions
6. `finally` set `thinking = false`

Default actions fallback: `['Plan ideation workshop', 'Generate ideas', 'Cluster and evaluate ideas', 'Complete Ideation']`

### `handleAction` changes

Current flow (line 345):
```ts
const response = getIdeationResponse(action) ?? getGenericResponse(files)
await addEntry(response)
```

New flow:
```ts
const response = getIdeationResponse(action)
if (response) {
  await addEntry(response)
} else {
  await askAI(content)  // content already includes file names if uploaded
}
```

`getGenericResponse()` is removed (no longer needed).

### Imports

Add `readApiError` from `../../lib/apiError` and `type { ChatMessage as APIChatMessage, ChatResponse } from '../api/chat'`.

---

## Data Flow

```
User freetext / unknown action
  → addEntry(user message)
  → askAI(content)
    → build history from entries.slice(-12) + new user message
    → POST /api/chat { messages, phase: 'ideation', projectContext }
    → addEntry(AI response with heading + content + actions)
```

Known actions (Plan workshop, Generate ideas, Cluster and evaluate, individual methods) continue to use static responses for instant feedback.

---

## Files Changed

- `pages/[projectId]/ideation.tsx` — add imports, `projectContext` memo, `askAI()`, update `handleAction`

No new files, no API routes, no type changes needed.

---

## Error Handling

- API error: add entry with `⚠️ AI error` heading + error message + default actions
- Network error: add entry with `⚠️ Connection error` heading + technical detail + default actions
- Both patterns identical to `design.tsx`

---

## Testing

Manual verification:
1. Type freetext in Ideation → AI responds (not static generic message)
2. Click "Plan ideation workshop" → static response still works
3. Click a method like "Braindump" → static method detail still works
4. Upload a file + submit → file names appear in AI prompt context
