import React, { useEffect, useState } from 'react'
import AppShell from '../../components/AppShell'
import { usePhase } from '../../lib/usePhase'
import { getQuestionnaire } from '../../lib/storage'
import { derivePlanTier, getRecommendedPhases } from '../../lib/project'
import { computeHints } from '../../lib/hints'
import type { PlanTier } from '../../lib/project'
import type { ProjectHint } from '../../lib/hints'
import localforage from 'localforage'

// ── Duration helpers ──────────────────────────────────────────────────────────
const DURATION_LABELS = ['6 weeks', '3 months', '6 months', '1 year', '2+ years']
const DURATION_MONTHS = [1.5, 3, 6, 12, 24]

const DEV_SCOPES = new Set(['mvp', 'full-product'])

function computeDuration(answers: Record<string, string | string[]>) {
  const dIdx = Math.max(0, Math.min(4, parseInt(answers['project-duration'] as string || '3', 10) - 1))
  const totalMonths = DURATION_MONTHS[dIdx]
  const totalLabel = DURATION_LABELS[dIdx]
  const scope = answers['deadline-scope'] as string || ''
  const hasDev = DEV_SCOPES.has(scope)
  const devMonths = hasDev ? 3 : 0
  const uxMonths = Math.max(0, totalMonths - devMonths)
  const isCritical = hasDev && totalMonths < 3
  return { totalMonths, totalLabel, uxMonths, hasDev, isCritical, dIdx }
}

function monthsToLabel(m: number): string {
  if (m <= 1.5) return '~6 weeks'
  if (m <= 3) return '~3 months'
  if (m <= 6) return '~6 months'
  if (m <= 12) return '~1 year'
  return '2+ years'
}

// ── Phase data ────────────────────────────────────────────────────────────────
interface PhaseDef {
  id: string
  label: string
  emoji: string
  goal: string
  outcome: string
  methods: Record<PlanTier, string[]>
  durationWeeks: Record<PlanTier, string>
}

const SCOPE_OUTCOME_LABELS: Record<string, string> = {
  'research-only':  'Research insights & validated user needs',
  'idea-finalized': 'Finalized concept / product idea',
  'design-handoff': 'Design handoff — ready for development',
  'prototype':      'Tested interactive prototype',
  'mvp':            'Shipped MVP (development included)',
  'full-product':   'Fully launched product (development included)',
  'unknown':        'To be determined',
}

const PHASE_DEFS: PhaseDef[] = [
  {
    id: 'understand',
    label: 'Understand',
    emoji: '🔍',
    goal: 'Deeply understand your users, their needs, behaviours, and the context in which they use your product.',
    outcome: 'Research insights & documented user needs',
    methods: {
      full:     ['Contextual Interviews', 'Diary Studies', 'Survey', 'Expert Interviews', 'Observation'],
      focused:  ['Contextual Interviews', 'Expert Interviews'],
      minimal:  ['Contextual Interviews'],
    },
    durationWeeks: { full: '2–3 weeks', focused: '1–2 weeks', minimal: '1 week' },
  },
  {
    id: 'define',
    label: 'Define',
    emoji: '🎯',
    goal: 'Synthesise your research into clear problem statements, personas, and user journeys.',
    outcome: 'Personas, user journey maps & clear problem statements',
    methods: {
      full:    ['Empathy Mapping', 'Persona Creation', 'User Journey Map', 'Problem Statement', 'Jobs-to-be-Done'],
      focused: ['Persona Creation', 'Problem Statement'],
      minimal: ['Problem Statement'],
    },
    durationWeeks: { full: '1–2 weeks', focused: '1 week', minimal: '3–4 days' },
  },
  {
    id: 'ideation',
    label: 'Ideation',
    emoji: '💡',
    goal: 'Generate, explore, and cluster creative solutions to the defined problem.',
    outcome: 'Prioritised solution concepts ready for design',
    methods: {
      full:    ['Brainstorming Workshop', 'Brainwriting', 'SCAMPER', 'Crazy 8s', 'How Might We'],
      focused: ['Brainwriting', 'How Might We'],
      minimal: ['Brainwriting'],
    },
    durationWeeks: { full: '1–2 weeks', focused: '1 week', minimal: '2–3 days' },
  },
  {
    id: 'design',
    label: 'Design',
    emoji: '🎨',
    goal: 'Create testable representations of your best ideas — from sketches to high-fidelity prototypes.',
    outcome: 'Wireframes & interactive prototype ready for testing',
    methods: {
      full:    ['Wireframing', 'Concept Sheets', 'Storyboarding', 'Paper Prototyping', 'Digital Prototype'],
      focused: ['Wireframing', 'Digital Prototype'],
      minimal: ['Wireframing', 'Digital Prototype'],
    },
    durationWeeks: { full: '2–3 weeks', focused: '1–2 weeks', minimal: '1–2 weeks' },
  },
  {
    id: 'testing',
    label: 'Testing',
    emoji: '🧪',
    goal: 'Validate your design with real users, identify issues, and refine based on evidence.',
    outcome: 'Validated design with documented usability findings',
    methods: {
      full:    ['Usability Testing (Think-Aloud)', 'A/B Testing', 'Expert Review', 'Survey'],
      focused: ['Usability Testing (Think-Aloud)', 'Expert Review'],
      minimal: ['Usability Testing (Think-Aloud)'],
    },
    durationWeeks: { full: '1–2 weeks', focused: '1 week', minimal: '3–4 days' },
  },
]

function getPhaseMethods(phase: PhaseDef, tier: PlanTier, hints: ProjectHint[]): string[] {
  // Check for a replacement from hints (e.g. redesign swaps Understand methods)
  for (const hint of hints) {
    for (const effect of hint.effects ?? []) {
      if (effect.phaseId === phase.id && effect.replaceMethods) return effect.replaceMethods
    }
  }
  let methods = [...phase.methods[tier]]
  // Apply prepend from hints (e.g. global adds legal research to Understand)
  for (const hint of hints) {
    for (const effect of hint.effects ?? []) {
      if (effect.phaseId === phase.id && effect.prependMethods) {
        methods = [...effect.prependMethods, ...methods]
      }
    }
  }
  // Apply maxMethods cap
  let max = Infinity
  for (const hint of hints) {
    for (const effect of hint.effects ?? []) {
      if (effect.phaseId === phase.id && effect.maxMethods !== undefined) {
        max = Math.min(max, effect.maxMethods)
      }
    }
  }
  return methods.slice(0, max === Infinity ? undefined : max)
}

// ── Tier badge ────────────────────────────────────────────────────────────────
function TierBadge({ tier }: { tier: PlanTier }) {
  const map: Record<PlanTier, { label: string; color: string; bg: string }> = {
    full:    { label: 'Full process',    color: '#34d399', bg: 'rgba(52,211,153,0.12)' },
    focused: { label: 'Focused process', color: '#60a5fa', bg: 'rgba(96,165,250,0.12)' },
    minimal: { label: 'Minimal process', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  }
  const { label, color, bg } = map[tier]
  return (
    <span
      className="text-xs font-semibold px-3 py-1 rounded-full"
      style={{ background: bg, color, border: `1px solid ${color}33` }}
    >
      {label}
    </span>
  )
}

// ── Sparkle / adapted banner ──────────────────────────────────────────────────
function AdaptedBanner() {
  return (
    <div
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl mb-6 text-sm"
      style={{
        background: 'rgba(108,99,255,0.10)',
        border: '1px solid rgba(108,99,255,0.25)',
        color: 'var(--color-accent)',
      }}
    >
      {/* Sparkle icon */}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z"
          stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="rgba(108,99,255,0.3)" />
      </svg>
      <span>Adapted to your previous inputs</span>
    </div>
  )
}

// ── Phase stepper ─────────────────────────────────────────────────────────────
function PhaseStepper({ phases }: { phases: PhaseDef[] }) {
  return (
    <div className="flex items-center gap-0 mb-8 overflow-x-auto pb-1">
      {phases.map((phase, i) => (
        <React.Fragment key={phase.id}>
          <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
              style={{ background: 'rgba(108,99,255,0.15)', border: '2px solid rgba(108,99,255,0.35)' }}
            >
              {phase.emoji}
            </div>
            <span className="text-xs font-medium text-center" style={{ color: '#c0c4d6', minWidth: 60 }}>
              {phase.label}
            </span>
          </div>
          {i < phases.length - 1 && (
            <div
              className="flex-1 h-0.5 mx-1 mt-[-12px]"
              style={{ background: 'linear-gradient(to right, rgba(108,99,255,0.4), rgba(108,99,255,0.15))', minWidth: 24 }}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  )
}

// ── Phase card ────────────────────────────────────────────────────────────────
function PhaseCard({ phase, tier, hints, index }: {
  phase: PhaseDef
  tier: PlanTier
  hints: ProjectHint[]
  index: number
}) {
  const methods = getPhaseMethods(phase, tier, hints)
  const duration = phase.durationWeeks[tier]
  const noteEffects = hints.flatMap(h =>
    (h.effects ?? []).filter(e => e.phaseId === phase.id && e.note).map(e => e.note!)
  )

  return (
    <div
      className="rounded-2xl p-6 mb-4"
      style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
            style={{ background: 'rgba(108,99,255,0.15)' }}
          >
            {phase.emoji}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium" style={{ color: '#8b91a8' }}>Phase {index + 1}</span>
            </div>
            <h3 className="text-base font-bold" style={{ color: '#e8eaf0' }}>{phase.label}</h3>
          </div>
        </div>
        <span
          className="text-xs font-medium px-3 py-1 rounded-full flex-shrink-0"
          style={{ background: 'var(--color-surface-2)', color: '#8b91a8', border: '1px solid var(--color-border)' }}
        >
          ⏱ {duration}
        </span>
      </div>

      {/* Goal */}
      <p className="text-sm mb-3 leading-relaxed" style={{ color: '#a0a6bc' }}>{phase.goal}</p>

      {/* Planned outcome — subtle inline */}
      <p className="text-xs mb-4" style={{ color: '#5a5f78' }}>
        <span className="font-semibold" style={{ color: '#6b7099' }}>Outcome: </span>
        {phase.outcome}
      </p>

      {/* Methods */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider mb-2.5" style={{ color: '#8b91a8' }}>
          Recommended Methods
        </p>
        <div className="flex flex-wrap gap-2">
          {methods.map(m => (
            <span
              key={m}
              className="text-xs px-3 py-1.5 rounded-lg"
              style={{
                background: 'rgba(108,99,255,0.1)',
                border: '1px solid rgba(108,99,255,0.25)',
                color: '#c0c4d6',
              }}
            >
              {m}
            </span>
          ))}
        </div>
      </div>

      {/* Hint notes specific to this phase */}
      {noteEffects.length > 0 && (
        <div
          className="mt-4 px-3 py-2.5 rounded-xl text-xs leading-relaxed"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', color: '#fbbf24' }}
        >
          💡 {noteEffects.join(' ')}
        </div>
      )}
    </div>
  )
}

// ── Hint card ─────────────────────────────────────────────────────────────────
const HINT_COLORS: Record<string, { border: string; bg: string; icon: string }> = {
  b2b:          { border: '#60a5fa', bg: 'rgba(96,165,250,0.07)',  icon: '#60a5fa' },
  b2c:          { border: '#34d399', bg: 'rgba(52,211,153,0.07)',  icon: '#34d399' },
  'limited-time': { border: '#f59e0b', bg: 'rgba(245,158,11,0.07)', icon: '#f59e0b' },
  'small-budget': { border: '#f59e0b', bg: 'rgba(245,158,11,0.07)', icon: '#f59e0b' },
  redesign:     { border: '#a78bfa', bg: 'rgba(167,139,250,0.07)', icon: '#a78bfa' },
  global:       { border: '#34d399', bg: 'rgba(52,211,153,0.07)',  icon: '#34d399' },
  'dominant-po':{ border: '#f87171', bg: 'rgba(248,113,113,0.07)', icon: '#f87171' },
  regulations:  { border: '#fb923c', bg: 'rgba(251,146,60,0.07)',  icon: '#fb923c' },
}

function HintCard({ hint }: { hint: ProjectHint }) {
  const [open, setOpen] = useState(false)
  const colors = HINT_COLORS[hint.id] ?? { border: '#6c63ff', bg: 'rgba(108,99,255,0.07)', icon: '#6c63ff' }

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: `1px solid ${colors.border}33`, background: colors.bg }}
    >
      {/* Coloured left stripe */}
      <div className="flex">
        <div className="w-1 flex-shrink-0 rounded-l-2xl" style={{ background: colors.border }} />
        <div className="flex-1 p-5">
          <button
            onClick={() => setOpen(o => !o)}
            className="w-full flex items-center justify-between gap-3 text-left"
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">{hint.icon}</span>
              <span className="text-sm font-bold" style={{ color: '#e8eaf0' }}>{hint.title}</span>
            </div>
            <svg
              width="16" height="16" viewBox="0 0 24 24" fill="none"
              className="flex-shrink-0 transition-transform"
              style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', color: colors.icon }}
            >
              <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {open && (
            <div className="mt-4 text-sm leading-relaxed space-y-2" style={{ color: '#a0a6bc' }}>
              {hint.body.split('\n').map((line, i) => {
                if (line.startsWith('**') && line.endsWith('**')) {
                  return <p key={i} className="font-bold" style={{ color: '#e8eaf0' }}>{line.replace(/\*\*/g, '')}</p>
                }
                if (line.startsWith('- ')) {
                  return <p key={i} className="pl-3" style={{ borderLeft: `2px solid ${colors.border}55` }}>{'• ' + line.slice(2)}</p>
                }
                return line ? <p key={i}>{line}</p> : null
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Critical warning view ────────────────────────────────────────────────────
function CriticalWarning({ onKickOff, onRedo }: { onKickOff: () => void; onRedo: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8 py-16">
      <div className="max-w-lg w-full text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-6"
          style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)' }}
        >
          ⛔
        </div>
        <h2 className="text-2xl font-bold mb-3" style={{ color: '#e8eaf0' }}>
          Timeline Not Feasible
        </h2>
        <p className="text-sm leading-relaxed mb-8" style={{ color: '#a0a6bc' }}>
          Your selected timeline is <strong style={{ color: '#f87171' }}>less than 3 months</strong>, but your scope includes
          implementation and development — which alone requires at least 3 months.{' '}
          <br /><br />
          This combination is not realistic and will likely result in a product that is either incomplete
          or built without proper UX validation. Please discuss this with the responsible stakeholders
          and consider extending the timeline or reducing scope before continuing.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onRedo}
            className="px-6 py-3 rounded-xl text-sm font-semibold transition-colors"
            style={{ background: 'var(--color-accent)', color: '#fff' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
          >
            ↩ Do questionnaire again
          </button>
          <button
            onClick={onKickOff}
            className="px-6 py-3 rounded-xl text-sm font-medium transition-colors"
            style={{
              background: 'var(--color-surface-2)',
              border: '1.5px solid var(--color-border)',
              color: '#c0c4d6',
            }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
          >
            Go to Project Kick Off
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Download icon ─────────────────────────────────────────────────────────────
function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ── Action bar ────────────────────────────────────────────────────────────────
function PlanActionBar({ onDownload, onKickOff, onStart }: {
  onDownload: () => void
  onKickOff: () => void
  onStart: () => void
}) {
  return (
    <div
      className="flex items-center justify-between gap-4 px-8 py-4 border-t flex-shrink-0"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}
    >
      <button
        onClick={onDownload}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
        style={{ color: '#8b91a8' }}
        onMouseEnter={e => (e.currentTarget.style.color = '#c0c4d6')}
        onMouseLeave={e => (e.currentTarget.style.color = '#8b91a8')}
      >
        <DownloadIcon />
        Download Plan
      </button>

      <div className="flex items-stretch rounded-xl overflow-hidden"
        style={{ border: '1.5px solid var(--color-border)' }}>
        <button
          onClick={onKickOff}
          className="px-5 py-2.5 text-sm font-medium transition-colors"
          style={{ background: 'var(--color-surface-2)', color: '#c0c4d6', borderRight: '1.5px solid var(--color-border)' }}
          onMouseEnter={e => { e.currentTarget.style.color = '#e8eaf0' }}
          onMouseLeave={e => { e.currentTarget.style.color = '#c0c4d6' }}
        >
          Project Kick Off
        </button>
        <button
          onClick={onStart}
          className="px-5 py-2.5 text-sm font-semibold flex items-center gap-2 transition-colors"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
        >
          Start Understand Phase
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// ── PDF generation ────────────────────────────────────────────────────────────
function generatePlanHTML(opts: {
  totalLabel: string
  uxMonths: number
  tier: PlanTier
  phaseDefs: PhaseDef[]
  hints: ProjectHint[]
  projectName?: string
  safeAnswers: Record<string, string | string[]>
}): string {
  const { totalLabel, uxMonths, tier, phaseDefs, hints, projectName, safeAnswers } = opts

  const tierLabels: Record<PlanTier, string> = {
    full: 'Full process', focused: 'Focused process', minimal: 'Minimal process',
  }

  const phasesHTML = phaseDefs.map((phase, i) => {
    const methods = getPhaseMethods(phase, tier, hints)
    const duration = phase.durationWeeks[tier]
    const methodsHTML = methods.map(m =>
      `<span style="display:inline-block;padding:3px 10px;margin:3px 3px 0 0;border-radius:6px;background:#f0f0f8;color:#444;font-size:11px;">${m}</span>`
    ).join('')
    return `
      <div style="margin-bottom:20px;padding:16px 20px;border:1.5px solid #e5e7eb;border-radius:12px;background:#fafafa;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:18px;">${phase.emoji}</span>
            <div>
              <span style="font-size:10px;color:#999;display:block;margin-bottom:1px;">Phase ${i + 1}</span>
              <strong style="font-size:14px;color:#111;">${phase.label}</strong>
            </div>
          </div>
          <span style="font-size:11px;color:#666;background:#f0f0f0;padding:3px 10px;border-radius:20px;">⏱ ${duration}</span>
        </div>
        <p style="font-size:12px;color:#555;margin:0 0 8px;line-height:1.5;">${phase.goal}</p>
        <div style="background:#efffef;border:1px solid #c6f0d4;border-radius:8px;padding:8px 12px;margin-bottom:10px;">
          <span style="font-size:10px;font-weight:700;color:#22863a;display:block;margin-bottom:2px;text-transform:uppercase;letter-spacing:.05em;">Planned Outcome</span>
          <span style="font-size:12px;color:#444;">${phase.outcome}</span>
        </div>
        <div>
          <span style="font-size:10px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:.05em;display:block;margin-bottom:4px;">Recommended Methods</span>
          ${methodsHTML}
        </div>
      </div>`
  }).join('')

  const hintsHTML = hints.length > 0 ? `
    <h2 style="font-size:14px;font-weight:700;margin:24px 0 10px;color:#111;">💬 Hints for Your Project</h2>
    ${hints.map(h => `
      <div style="margin-bottom:12px;padding:12px 16px;border-left:3px solid #6c63ff;border-radius:0 8px 8px 0;background:#f7f7ff;">
        <div style="font-size:13px;font-weight:700;color:#111;margin-bottom:4px;">${h.icon} ${h.title}</div>
        <p style="font-size:12px;color:#555;margin:0;line-height:1.5;">${h.body.replace(/\*\*/g, '').split('\n').filter(Boolean).slice(0, 3).join(' ')}</p>
      </div>`).join('')}
  ` : ''

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>UXORA — Project Plan${projectName ? ` · ${projectName}` : ''}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 40px 48px; color: #111; background: #fff; }
    @media print { body { padding: 24px 32px; } }
  </style>
</head>
<body>
  <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:6px;">
    <h1 style="font-size:22px;font-weight:800;color:#111;">🗺️ Project Plan${projectName ? ` — ${projectName}` : ''}</h1>
    <span style="font-size:11px;color:#888;margin-top:4px;">UXORA</span>
  </div>
  <p style="font-size:12px;color:#888;margin-bottom:20px;">${tierLabels[tier]} · ${new Date().toLocaleDateString()}</p>

  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0;border:1.5px solid #e5e7eb;border-radius:12px;overflow:hidden;margin-bottom:8px;">
    ${[
      ['Total Timeline', totalLabel],
      ['UX Process', monthsToLabel(uxMonths)],
      ['Phases', `${phaseDefs.length} phases`],
    ].map(([label, value], i) =>
      `<div style="padding:12px 16px;${i < 2 ? 'border-right:1.5px solid #e5e7eb;' : ''}background:#fafafa;">
        <div style="font-size:10px;font-weight:700;color:#999;text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px;">${label}</div>
        <div style="font-size:13px;font-weight:700;color:#111;">${value}</div>
      </div>`
    ).join('')}
  </div>
  <div style="padding:12px 16px;border:1.5px solid #e5e7eb;border-top:none;border-radius:0 0 12px 12px;background:#fafafa;margin-bottom:24px;">
    <div style="font-size:10px;font-weight:700;color:#999;text-transform:uppercase;letter-spacing:.05em;margin-bottom:3px;">Total Outcome</div>
    <div style="font-size:13px;font-weight:700;color:#111;">${SCOPE_OUTCOME_LABELS[safeAnswers['deadline-scope'] as string] ?? 'To be determined'}</div>
  </div>

  <h2 style="font-size:14px;font-weight:700;margin-bottom:12px;color:#111;">📌 Phase Details</h2>
  ${phasesHTML}
  ${hintsHTML}
  <p style="margin-top:32px;font-size:10px;color:#bbb;text-align:center;">Generated by UXORA — ${new Date().toLocaleDateString()}</p>
</body>
</html>`
}

// ── General plan data ─────────────────────────────────────────────────────────
const GENERAL_PLAN_PHASES = [
  {
    id: 'understand',
    label: 'Understand',
    emoji: '🔍',
    goal: 'Understand your users, their needs, and the problem space.',
    duration: '3–4 weeks',
    methods: [
      'User Research',
      'User Interviews',
      'User Testing',
      'Standardized Questionnaires',
    ],
  },
  {
    id: 'define',
    label: 'Define',
    emoji: '🎯',
    goal: 'Synthesise your research into clear problem statements and user profiles.',
    duration: '1–2 weeks',
    methods: [
      'Personas',
      'User Journeys',
      'Problem Statements',
      'User Stories',
    ],
  },
  {
    id: 'ideation',
    label: 'Ideation',
    emoji: '💡',
    goal: 'Generate and explore creative solutions to the defined problem.',
    duration: '~2 weeks (incl. preparation and analysis of results)',
    methods: [
      'Ideation Workshop',
      'Brainstorming',
      'How-Might-We',
      'Crazy8',
      'Card Sorting',
      'User Value Ranking',
    ],
  },
  {
    id: 'design',
    label: 'Design',
    emoji: '🎨',
    goal: 'Translate ideas into concrete design artefacts.',
    duration: '2–3 weeks (wireframes ~2 weeks; longer if mock-ups needed)',
    methods: [
      'Concept Sheet',
      'Value Proposition Canvas',
    ],
  },
  {
    id: 'testing',
    label: 'Testing',
    emoji: '🧪',
    goal: 'Validate your design with real users and iterate.',
    duration: '4–5 weeks (prototype + prepare + moderate + analyze)',
    methods: [
      'Create Prototype',
      'Do Usability Testing',
      'Standardized Questionnaire (SUS or QUIS)',
    ],
  },
]

function generateGeneralPlanHTML(projectName?: string): string {
  const phaseSections = GENERAL_PLAN_PHASES.map((phase, i) => `
    <div style="margin-bottom:24px;padding:20px;border:1px solid #e5e7eb;border-radius:12px;background:#fff;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
        <div style="width:32px;height:32px;border-radius:50%;background:#ede9fe;color:#6c63ff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex-shrink:0;">
          ${i + 1}
        </div>
        <div>
          <div style="font-weight:700;font-size:15px;color:#111;">${phase.emoji} ${phase.label}</div>
          <div style="font-size:12px;color:#6b7280;">${phase.duration}</div>
        </div>
      </div>
      <p style="font-size:13px;color:#374151;margin-bottom:12px;">${phase.goal}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${phase.methods.map(m => `<span style="padding:4px 10px;border-radius:20px;background:#f3f4f6;color:#374151;font-size:12px;">${m}</span>`).join('')}
      </div>
    </div>
  `).join('')

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>General Project Plan${projectName ? ` — ${projectName}` : ''}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff; color: #111; padding: 40px; max-width: 800px; margin: 0 auto; }
  h1 { font-size: 26px; font-weight: 800; color: #111; margin-bottom: 6px; }
  .subtitle { font-size: 13px; color: #6b7280; margin-bottom: 8px; }
  .info-box { background: #f5f3ff; border: 1px solid #ede9fe; border-radius: 10px; padding: 14px 18px; margin-bottom: 28px; font-size: 13px; color: #4b5563; }
  .section-title { font-size: 16px; font-weight: 700; color: #111; margin-bottom: 14px; }
  @media print { body { padding: 24px; } }
</style>
</head>
<body>
  <h1>🗺️ General Project Plan</h1>
  ${projectName ? `<p class="subtitle">${projectName}</p>` : ''}
  <div class="info-box">
    This is a general UX project plan based on recommended design thinking methods. Fill out the project questionnaire to generate a personalised plan.
  </div>
  <div class="section-title">📋 Phase Overview</div>
  ${phaseSections}
  <p style="margin-top:32px;font-size:10px;color:#bbb;text-align:center;">Generated by UXORA — ${new Date().toLocaleDateString()}</p>
</body>
</html>`
}

function GeneralPlanView({ projectName, onStart }: { projectName?: string; onStart: () => void }) {
  function handleDownload() {
    const html = generateGeneralPlanHTML(projectName)
    const win = window.open('', '_blank', 'width=900,height=1000')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 400)
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
              🗺️ General Project Plan
            </h1>
            {projectName && (
              <p className="text-sm" style={{ color: '#8b91a8' }}>{projectName}</p>
            )}
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'rgba(108,99,255,0.15)', color: '#6c63ff', border: '1px solid rgba(108,99,255,0.3)' }}>
            General
          </span>
        </div>

        <div className="mt-4 rounded-xl p-4" style={{ background: 'rgba(108,99,255,0.08)', border: '1px solid rgba(108,99,255,0.2)' }}>
          <p className="text-sm" style={{ color: '#a0a6bc' }}>
            This is a general UX project plan based on recommended design thinking methods. Fill out the project questionnaire to get a personalised plan tailored to your specific project.
          </p>
        </div>
      </div>

      {/* Phase cards */}
      <div className="mb-8">
        <h2 className="text-lg font-bold mb-4" style={{ color: '#e8eaf0' }}>📋 Phase Overview</h2>
        {GENERAL_PLAN_PHASES.map((phase, i) => (
          <div
            key={phase.id}
            className="mb-4 rounded-2xl p-5"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold"
                style={{ background: 'rgba(108,99,255,0.15)', color: '#6c63ff', border: '1px solid rgba(108,99,255,0.3)' }}
              >
                {i + 1}
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: '#e8eaf0' }}>
                  {phase.emoji} {phase.label}
                </p>
                <p className="text-xs" style={{ color: '#8b91a8' }}>{phase.duration}</p>
              </div>
            </div>
            <p className="text-sm mb-3" style={{ color: '#a0a6bc' }}>{phase.goal}</p>
            <div className="flex flex-wrap gap-2">
              {phase.methods.map(m => (
                <span
                  key={m}
                  className="px-3 py-1 rounded-full text-xs"
                  style={{ background: 'var(--color-surface-2)', color: '#c4c8d8', border: '1px solid var(--color-border)' }}
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={handleDownload}
          className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
          style={{ background: 'rgba(108,99,255,0.15)', color: '#6c63ff', border: '1.5px solid rgba(108,99,255,0.4)' }}
        >
          ⬇ Download as PDF
        </button>
        <button
          onClick={onStart}
          className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
        >
          Start your UX process →
        </button>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ProjectPlanPage() {
  const { project, loading, completePhase, appendPhases, projectId } = usePhase('project-plan')
  const [answers, setAnswers] = useState<Record<string, string | string[]> | null>(null)
  const [answersLoaded, setAnswersLoaded] = useState(false)
  const [hasQuestionnaire, setHasQuestionnaire] = useState(false)
  const [showGeneralPlan, setShowGeneralPlan] = useState(false)

  useEffect(() => {
    if (!projectId) return
    Promise.all([
      getQuestionnaire(projectId),
      localforage.getItem<boolean>(`generic-plan:${projectId}`),
    ]).then(([a, isGeneric]) => {
      if (isGeneric) {
        setHasQuestionnaire(false)
        setShowGeneralPlan(true)
        setAnswers({})
      } else {
        const filled = a !== null && typeof a === 'object' && Object.keys(a).length > 0
        setHasQuestionnaire(filled)
        setAnswers(filled ? a : {})
      }
      setAnswersLoaded(true)
    })
  }, [projectId])

  async function activatePhases() {
    const tier = derivePlanTier(answers ?? {})
    const phases = getRecommendedPhases(tier)
    await appendPhases(phases)
    return phases
  }

  async function handleStart() {
    const phases = await activatePhases()
    const first = phases[0]
    if (first) await completePhase(first.id)
  }

  async function handleKickOff() {
    await completePhase('kick-off')
  }

  async function handleRedo() {
    await completePhase('project-start')
  }

  async function handleGeneralStart() {
    const phases = getRecommendedPhases('full')
    await appendPhases(phases)
    const first = phases[0]
    if (first) await completePhase(first.id)
  }

  if (loading || !answersLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
        <span className="text-sm" style={{ color: '#8b91a8' }}>Building your plan…</span>
      </div>
    )
  }

  const safeAnswers = answers ?? {}
  const { totalLabel, uxMonths, isCritical } = computeDuration(safeAnswers)
  const tier = derivePlanTier(safeAnswers)
  const hints = computeHints(safeAnswers)

  // Phases shown for this tier
  const phaseDefs = PHASE_DEFS.filter(p => {
    if (tier === 'minimal' && p.id === 'define') return false
    return true
  })

  function handleDownload() {
    const html = generatePlanHTML({ totalLabel, uxMonths, tier, phaseDefs, hints, projectName: project?.name, safeAnswers })
    const win = window.open('', '_blank', 'width=900,height=1000')
    if (!win) return
    win.document.write(html)
    win.document.close()
    win.focus()
    setTimeout(() => win.print(), 400)
  }

  if (isCritical) {
    return (
      <AppShell crumbs={[...(project?.name ? [{ label: project.name }] : []), { label: 'Project Plan' }]}>
        <CriticalWarning onKickOff={handleKickOff} onRedo={handleRedo} />
      </AppShell>
    )
  }

  return (
    <AppShell crumbs={[...(project?.name ? [{ label: project.name }] : []), { label: 'Project Plan' }]}>
      {!hasQuestionnaire && !showGeneralPlan ? (
        <div className="flex-1 overflow-y-auto px-8 py-10">
          <div className="max-w-2xl mx-auto w-full">
            <div className="mb-8">
              <h1 className="text-3xl font-bold mb-3" style={{ color: '#e8eaf0' }}>🗺️ Project Plan</h1>
              <p className="text-sm" style={{ color: '#8b91a8' }}>
                Choose how you would like to generate your project plan.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              <button
                onClick={() => setShowGeneralPlan(true)}
                className="rounded-2xl p-6 text-left transition-all"
                style={{ background: 'var(--color-surface)', border: '1.5px solid rgba(108,99,255,0.4)', cursor: 'pointer' }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">🗺️</span>
                  <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>Generate General Project Plan</h2>
                </div>
                <p className="text-sm" style={{ color: '#8b91a8' }}>
                  Get a ready-made 5-phase design thinking plan with recommended methods. No configuration needed.
                </p>
              </button>

              <button
                onClick={handleRedo}
                className="rounded-2xl p-6 text-left transition-all"
                style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', cursor: 'pointer' }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">📋</span>
                  <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>Fill Questionnaire for Individual Plan</h2>
                </div>
                <p className="text-sm" style={{ color: '#8b91a8' }}>
                  Answer a few questions to get a personalised plan tailored to your project's scope, team, and timeline.
                </p>
              </button>
            </div>
          </div>
        </div>
      ) : !hasQuestionnaire && showGeneralPlan ? (
        <div className="flex-1 overflow-y-auto px-8 py-10">
          <div className="max-w-2xl mx-auto w-full">
            <button
              onClick={() => setShowGeneralPlan(false)}
              className="flex items-center gap-1 text-xs mb-6"
              style={{ color: '#8b91a8' }}
            >
              ← Back
            </button>
            <GeneralPlanView projectName={project?.name} onStart={handleGeneralStart} />
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-8 py-10" style={{ overflowAnchor: 'none' } as React.CSSProperties}>
            <div className="max-w-2xl mx-auto w-full">

              <AdaptedBanner />

              {/* ── Header ── */}
              <div className="mb-8">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#e8eaf0' }}>
                      🗺️ Your Project Plan
                    </h1>
                    {project?.name && (
                      <p className="text-sm" style={{ color: '#8b91a8' }}>{project.name}</p>
                    )}
                  </div>
                  <TierBadge tier={tier} />
                </div>

                {/* Duration summary — full-width grid */}
                <div
                  className="mt-5 rounded-xl overflow-hidden"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                >
                  <div className="grid grid-cols-3">
                    {[
                      { label: 'Total Timeline', value: totalLabel },
                      { label: 'UX Process', value: monthsToLabel(uxMonths) },
                      { label: 'Phases', value: `${phaseDefs.length} phases` },
                    ].map((item, i) => (
                      <div
                        key={item.label}
                        className="px-5 py-4"
                        style={{ borderRight: i < 2 ? '1px solid var(--color-border)' : 'none' }}
                      >
                        <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#8b91a8' }}>
                          {item.label}
                        </p>
                        <p className="text-sm font-bold" style={{ color: '#e8eaf0' }}>{item.value}</p>
                      </div>
                    ))}
                  </div>
                  {/* Total outcome row */}
                  <div className="px-5 py-4" style={{ borderTop: '1px solid var(--color-border)' }}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#8b91a8' }}>
                      Total Outcome
                    </p>
                    <p className="text-sm font-bold" style={{ color: '#e8eaf0' }}>
                      {SCOPE_OUTCOME_LABELS[safeAnswers['deadline-scope'] as string] ?? 'To be determined'}
                    </p>
                  </div>
                </div>
              </div>

              {/* ── Phase stepper ── */}
              <div className="mb-8">
                <h2 className="text-lg font-bold mb-4" style={{ color: '#e8eaf0' }}>📋 Phase Overview</h2>
                <div
                  className="p-5 rounded-2xl"
                  style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
                >
                  <PhaseStepper phases={phaseDefs} />
                  <p className="text-xs text-center" style={{ color: '#8b91a8' }}>
                    Each phase builds on the previous — don't skip, minimise instead.
                  </p>
                </div>
              </div>

              {/* ── Phase detail cards ── */}
              <div className="mb-8">
                <h2 className="text-lg font-bold mb-4" style={{ color: '#e8eaf0' }}>📌 Phase Details</h2>
                {phaseDefs.map((phase, i) => (
                  <PhaseCard key={phase.id} phase={phase} tier={tier} hints={hints} index={i} />
                ))}
              </div>

              {/* ── Hints section ── */}
              {hints.length > 0 && (
                <div className="mb-10">
                  <h2 className="text-lg font-bold mb-2" style={{ color: '#e8eaf0' }}>💬 Hints for Your Project</h2>
                  <p className="text-sm mb-4" style={{ color: '#8b91a8' }}>
                    Based on your answers, keep these in mind throughout the process.
                  </p>
                  <div className="flex flex-col gap-3">
                    {hints.map(hint => <HintCard key={hint.id} hint={hint} />)}
                  </div>
                </div>
              )}

            </div>
          </div>

          <PlanActionBar
            onDownload={handleDownload}
            onKickOff={handleKickOff}
            onStart={handleStart}
          />
        </>
      )}
    </AppShell>
  )
}
