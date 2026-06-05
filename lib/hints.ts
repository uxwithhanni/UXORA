import type { PhaseId } from '../types/project'

// ── Types ─────────────────────────────────────────────────────────────────────
export interface PhaseEffect {
  phaseId: PhaseId
  maxMethods?: number
  prependMethods?: string[]
  replaceMethods?: string[]
  note?: string
}

export interface ProjectHint {
  id: string
  icon: string
  title: string
  body: string
  effects?: PhaseEffect[]
}

// ── Hint definitions ──────────────────────────────────────────────────────────
const ALL_HINTS: Array<{
  id: string
  icon: string
  title: string
  body: string
  effects?: PhaseEffect[]
  match: (a: Record<string, string | string[]>) => boolean
}> = [
  {
    id: 'b2b',
    icon: '🏢',
    title: 'B2B Product',
    match: a => a['market-type'] === 'b2b',
    body: `**Small user groups, high complexity.** B2B products often serve a small number of users — but across very different roles with completely opposing needs and workflows. A single interface must satisfy a purchasing manager, an end user, and an administrator at the same time.

**Key considerations:**
- Your users are experts in their domain. Use their exact terminology — do not over-simplify. If the language feels too basic, users will struggle to find features.
- You will need to integrate a lot of functionality for different user groups. Avoid interface overload: use progressive disclosure, hidden menus, and show only primary functions by default. Secondary features should be one step away.
- **Form follows function.** Completing tasks and achieving goals comes first; aesthetics follow.
- Efficiency and effectiveness are paramount. Keep every interaction as short and direct as possible.
- The technical and organisational environment is usually fixed. Your product must integrate into existing systems, tools, and processes — not replace them.
- Design inspiration is useful, but direct UI borrowing from consumer apps rarely translates to B2B contexts.`,
    effects: [],
  },
  {
    id: 'b2c',
    icon: '👥',
    title: 'B2C Product',
    match: a => a['market-type'] === 'b2c',
    body: `**High volume, high expectations.** B2C products often reach a large and diverse audience with fewer distinct user groups — but with millions of individual users.

**Key considerations:**
- **Design has enormous value** in B2C. You are competing in a crowded market where aesthetics, feel, and emotional appeal drive adoption. Make it beautiful.
- You have access to a large user base — leverage it. **Quantitative methods** like A/B testing, funnel analysis, and large-scale surveys become your strongest tools.
- Trends move fast. Build a culture of frequent testing and iteration — what works today may feel dated in 12 months.
- Onboarding must be seamless. Users will leave immediately if the first experience is confusing.
- Accessibility and performance matter at scale — a slow or hard-to-use product loses users quietly.`,
    effects: [],
  },
  {
    id: 'limited-time',
    icon: '⏱',
    title: 'Tight Timeline',
    match: a => {
      const duration = parseInt(a['project-duration'] as string || '5', 10)
      const scope = a['deadline-scope'] as string
      return duration <= 2 || (duration <= 3 && (scope === 'full-product' || scope === 'mvp'))
    },
    body: `**Do not skip phases — minimise methods instead.** Every phase of the Design Thinking process exists for a reason. Skipping a phase does not save time; it creates expensive problems later.

**Recommendations:**
- **Request a timeline review.** Before accepting a tight deadline, push back: understand what the deadline represents, what the desired outcome actually is, and whether a phased delivery is possible.
- **Find a compromise.** Point out the most important features and agree on a focused scope. A smaller, well-designed product ships better than a large, half-tested one.
- **Go with an MVP.** Build the core of the product first, then extend it iteration by iteration.
- **Choose methods wisely.** Use a maximum of 1–2 methods per phase, selecting those with the highest signal-to-effort ratio.
- Development time must be protected. If the full product needs to be implemented by the deadline, the UX process must be front-loaded and compressed accordingly.`,
    effects: [
      { phaseId: 'understand', maxMethods: 2 },
      { phaseId: 'define', maxMethods: 2 },
      { phaseId: 'ideation', maxMethods: 2 },
      { phaseId: 'design', maxMethods: 2 },
      { phaseId: 'testing', maxMethods: 2 },
    ],
  },
  {
    id: 'small-budget',
    icon: '💰',
    title: 'Limited UX Budget',
    match: a => parseInt(a['budget'] as string || '5', 10) <= 2,
    body: `**Less budget means fewer methods — choose wisely.** A limited UX investment means you cannot run every method. That is fine — the goal is to get the highest-quality insight with the least cost.

**Recommendations:**
- Prioritise methods that deliver the most insight per hour: contextual interviews, moderated usability tests, and expert reviews often outperform expensive studies.
- Avoid costly setups (eye-tracking labs, large panel studies) unless they are strictly necessary.
- Use guerrilla testing and internal test users where possible.
- Focus on the most critical user flows — don't try to test everything.
- Same as with limited time: **go iteratively with an MVP** and extend the product when more budget becomes available.`,
    effects: [
      { phaseId: 'understand', maxMethods: 2 },
      { phaseId: 'define', maxMethods: 2 },
      { phaseId: 'ideation', maxMethods: 2 },
      { phaseId: 'design', maxMethods: 2 },
      { phaseId: 'testing', maxMethods: 2 },
    ],
  },
  {
    id: 'redesign',
    icon: '🔄',
    title: 'Redesign Project',
    match: a => a['is-redesign'] === 'yes',
    body: `**A redesign is not just making something prettier.** The goal of a redesign is to improve usability, better support user tasks, and address documented pain points — while keeping existing users on board.

**Key considerations:**
- **Keep existing users in the loop.** They know the system's strengths and weaknesses better than anyone. Use them as your primary research source.
- Understand how users currently work around problems. Often these workarounds reveal the most important design opportunities.
- Find out which features are used most (and least). Focus the redesign on high-traffic flows first.
- Evaluate whether additional functionality needs to be integrated as part of the redesign.
- **Ideation looks different here.** You are not generating entirely new ideas — you are collecting the necessary features and finding better ways to structure and present what already exists.`,
    effects: [
      {
        phaseId: 'understand',
        replaceMethods: ['User Interviews (existing users)', 'Heuristic Evaluation', 'Usage Analytics Review'],
        note: 'Focus on existing users and current pain points rather than broad market research.',
      },
      {
        phaseId: 'ideation',
        replaceMethods: ['Feature Inventory', 'Card Sorting', 'Interaction Improvement Workshop'],
        note: 'Skip open ideation workshops. Focus on restructuring and improving existing flows.',
      },
    ],
  },
  {
    id: 'global',
    icon: '🌍',
    title: 'Global / Multi-Country Product',
    match: a => {
      const geo = a['geo-scope']
      if (Array.isArray(geo)) return geo.includes('global') || geo.includes('multi-country')
      return geo === 'global' || geo === 'multi-country'
    },
    body: `**Different countries mean different laws, standards, and expectations.** Ignoring local regulations can be extremely costly to fix after launch — technical, legal, and UX debt compound quickly.

**Key considerations:**
- **Research legal requirements early** — ideally in the Understand phase. This includes data protection laws (GDPR, CCPA, PIPL), accessibility standards, financial regulations, and age verification requirements.
- Cultural differences affect UX directly: reading direction, colour meanings, payment preferences, trust signals, and information density vary widely.
- Consider localisation from the start. Building in language support, currency, date formats, and legal disclaimers late is significantly more expensive.
- Plan for content governance: who will maintain translations and regional content variants?`,
    effects: [
      {
        phaseId: 'understand',
        prependMethods: ['Legal & Regulatory Research (by country)', 'Cultural Research & Localisation Audit'],
        note: 'Research country-specific laws, standards, and cultural UX differences before proceeding.',
      },
    ],
  },
  {
    id: 'dominant-po',
    icon: '⚡',
    title: 'Dominant Stakeholder / Product Owner (B2B)',
    match: a => a['market-type'] === 'b2b',
    body: `**Strong opinions need strong evidence.** In many B2B projects, a dominant Product Owner or stakeholder pushes their personal vision — which can conflict with what users actually need.

**Recommendations:**
- Always argue with **data, not opinions.** Present numbers, usability test results, task completion rates, and error frequencies.
- Use UX heuristics (e.g., Nielsen's 10) to frame design decisions in established, objective principles.
- Document user quotes and pain points from research — first-person evidence is harder to dismiss than abstract arguments.
- Run usability tests and present the recordings. Seeing a real user struggle is more persuasive than any presentation slide.
- Frame every design recommendation in terms of **business impact**: faster task completion, fewer support tickets, higher adoption.`,
    effects: [],
  },
  {
    id: 'regulations',
    icon: '⚖️',
    title: 'Regulations & Legal Requirements',
    match: a => typeof a['compliance'] === 'string' && (a['compliance'] as string).trim().length > 0,
    body: `**Your product must comply with the regulations you've identified.** Non-compliance can block your launch, create legal liability, or result in significant fines.

**Regulations you mentioned:** *{{compliance}}*

**Recommendations:**
- Address compliance requirements **in the Understand phase** — before any design decisions are made.
- Involve a legal expert or Data Protection Officer (DPO) early if handling personal or sensitive data.
- Document your compliance decisions and rationale as you go.
- Include compliance acceptance criteria in your user stories and design specifications.
- Plan for a compliance review before launch.`,
    effects: [
      {
        phaseId: 'understand',
        prependMethods: ['Compliance & Regulatory Research', 'Legal Expert Interview / DPO Consultation'],
        note: 'Research all applicable regulations before starting design. Document compliance requirements explicitly.',
      },
    ],
  },
]

// ── Public API ────────────────────────────────────────────────────────────────
export function computeHints(answers: Record<string, string | string[]>): ProjectHint[] {
  return ALL_HINTS
    .filter(h => h.match(answers))
    .map(h => ({
      id: h.id,
      icon: h.icon,
      title: h.title,
      body: h.body.replace('{{compliance}}', (answers['compliance'] as string) || ''),
      effects: h.effects,
    }))
}

export function mergePhaseEffects(hints: ProjectHint[]): Map<PhaseId, PhaseEffect> {
  const map = new Map<PhaseId, PhaseEffect>()
  for (const hint of hints) {
    for (const effect of hint.effects ?? []) {
      const existing = map.get(effect.phaseId)
      if (!existing) {
        map.set(effect.phaseId, { ...effect })
      } else {
        // Take the most restrictive maxMethods
        if (effect.maxMethods !== undefined) {
          existing.maxMethods = existing.maxMethods !== undefined
            ? Math.min(existing.maxMethods, effect.maxMethods)
            : effect.maxMethods
        }
        if (effect.prependMethods) {
          existing.prependMethods = [...(existing.prependMethods ?? []), ...effect.prependMethods]
        }
        if (effect.replaceMethods) {
          existing.replaceMethods = effect.replaceMethods
        }
        if (effect.note) {
          existing.note = [existing.note, effect.note].filter(Boolean).join(' ')
        }
      }
    }
  }
  return map
}
