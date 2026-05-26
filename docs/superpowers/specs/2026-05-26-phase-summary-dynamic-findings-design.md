# Phase Summary — Dynamic Key Findings Design

**Date:** 2026-05-26  
**Status:** Approved  

---

## Problem

All phase summaries show a static hardcoded completion message. Per UXORA.md, the summary should list the most important findings and documents created during the phase. Currently only downloadable PDF artifacts are dynamic; insight cards for non-PDF outcomes are missing entirely.

---

## Scope

Add a "Key findings" section to the summary view of all phases that have outcomes:
- `understand.tsx`
- `define.tsx`
- `ideation.tsx`
- `design.tsx`
- `testing.tsx`

No AI, no API changes, no new types needed.

---

## What Counts as an Important Result

Two categories, both already distinguished in the data model:

| Category | Condition | Display |
|---|---|---|
| PDF artifact | `entry.researchContent` exists | Downloadable button (already implemented) |
| Insight card | `entry.isOutcome === true` AND no `researchContent` | Heading + 120-char excerpt |

Both categories pull exclusively from the current phase's `entries` array. No cross-phase data needed.

---

## Logic

### `summaryInsights` memo (new, each phase file)

```ts
const summaryInsights = useMemo(() =>
  entries
    .filter(e => e.isOutcome && !e.researchContent)
    .map(e => ({
      heading: e.heading ?? 'Finding',
      excerpt: stripMarkdown(e.content).slice(0, 120).trimEnd() + (e.content.length > 120 ? '…' : ''),
    }))
, [entries])
```

### `stripMarkdown` helper (new, shared utility)

Simple regex-based strip — removes `**`, `*`, `#`, `>`, backticks, bullet `•/-`, and leading whitespace. Lives in `lib/stripMarkdown.ts`.

```ts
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

---

## Summary View Changes

Each phase's `view === 'summary'` section gains a new block between the static intro text and the existing PDF artifacts list:

```
[✅ completion card]
  [static heading + description]
  [NEW: Key findings section — only if summaryInsights.length > 0]
    heading: "💡 Key findings from this phase"
    for each insight: card with heading + excerpt
  [existing: PDF artifacts section — only if summaryArtifacts.length > 0]
  [CTA buttons]
```

### Insight card design (consistent with existing artifact button style)

```tsx
<div className="rounded-xl px-4 py-3" style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)' }}>
  <p className="text-sm font-semibold mb-1" style={{ color: '#e8eaf0' }}>{insight.heading}</p>
  <p className="text-xs leading-relaxed" style={{ color: '#8b91a8' }}>{insight.excerpt}</p>
</div>
```

---

## Files Changed

| File | Change |
|---|---|
| `lib/stripMarkdown.ts` | New — `stripMarkdown()` utility |
| `pages/[projectId]/understand.tsx` | Add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/define.tsx` | Add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/ideation.tsx` | Add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/design.tsx` | Add `summaryInsights` memo + Key findings block |
| `pages/[projectId]/testing.tsx` | Add summary view + `summaryInsights` memo + Key findings block |

---

## Edge Cases

- **No outcomes at all**: Neither section renders — summary stays clean
- **Entry with very short content** (< 120 chars): No ellipsis appended
- **Entry heading missing**: Falls back to `'Finding'`
- **testing.tsx has no summary view**: Create one matching the pattern from other phases (static completion message + findings + PDF artifacts + "Complete Development Process" CTA)

---

## Testing

Manual verification per phase:
1. Complete any step that produces `isOutcome: true` (e.g. Generate user stories in Define)
2. Click "Complete [Phase]"
3. Summary shows insight card with heading + excerpt for that step
4. PDF artifacts still show as downloadable buttons
5. If no outcomes produced → Key findings section absent (no empty heading)
