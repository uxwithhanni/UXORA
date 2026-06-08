import React, { useState } from 'react'
import type { UsabilityBlocks } from '../types/project'

interface Props {
  onSubmit: (blocks: UsabilityBlocks) => void
  onSkip: () => void
}

const GENERIC_BLOCKS = [
  { key: 'preTesting' as const, label: 'Pre-Testing Questions', description: 'Demographics, experience level, prior product familiarity' },
  { key: 'taskScenarios' as const, label: 'Task Scenarios', description: 'Structured task descriptions for think-aloud testing' },
  { key: 'thinkAloud' as const, label: 'Think-Aloud Protocol', description: 'Observer instruction guide + space for session notes' },
  { key: 'openFeedback' as const, label: 'Open Feedback', description: 'Free-text: what worked well, what was frustrating' },
  { key: 'observationNotes' as const, label: 'Observation Notes', description: 'Structured observer sheet: timestamps + notes' },
]

const STANDARDIZED_OPTIONS: Array<{
  key: keyof UsabilityBlocks
  shortLabel: string
  label: string
  description: string
}> = [
  { key: 'sus', shortLabel: 'SUS', label: 'System Usability Scale (SUS)', description: '10 Likert-scale items. Industry standard. Score ≥ 68 = above average, ≥ 80 = excellent.' },
  { key: 'umuxLite', shortLabel: 'UMUX-Lite', label: 'UMUX-Lite', description: '2-item alternative to SUS. Correlates strongly with SUS. Ideal when time is limited.' },
  { key: 'ueq', shortLabel: 'UEQ', label: 'User Experience Questionnaire', description: '26 bipolar word pairs measuring pragmatic and hedonic UX quality.' },
  { key: 'quis', shortLabel: 'QUIS', label: 'QUIS — User Interface Satisfaction', description: '27 items covering screen design, terminology, feedback, and learning.' },
  { key: 'pssuq', shortLabel: 'PSSUQ', label: 'Post-Study System Usability Questionnaire', description: '16 items covering system usefulness, information quality, and interface quality.' },
  { key: 'attrakDiff', shortLabel: 'AttrakDiff', label: 'AttrakDiff', description: '28 word-pairs measuring pragmatic quality, hedonic identity, stimulation, and attractiveness.' },
  { key: 'suprQ', shortLabel: 'SUPR-Q', label: 'SUPR-Q (for websites)', description: '8 items covering usability, trust, loyalty, and visual appearance. Gives percentile rank.' },
  { key: 'nasaTlx', shortLabel: 'NASA-TLX', label: 'NASA Task Load Index', description: '6 subscales measuring mental, physical, and temporal demand plus effort and frustration.' },
  { key: 'postTaskRating', shortLabel: 'SEQ', label: 'Single Ease Question (SEQ)', description: '1-item, 7-point scale per task: "How difficult was this task?" Very fast and reliable.' },
  { key: 'nps', shortLabel: 'NPS', label: 'Net Promoter Score (NPS)', description: '1 item: likelihood to recommend (0–10). Measures loyalty. Needs ≥ 20 responses.' },
  { key: 'csat', shortLabel: 'CSAT', label: 'Customer Satisfaction Score (CSAT)', description: '1-item satisfaction score (1–5). Best paired with an open follow-up question.' },
]

function CheckCard({
  checked,
  label,
  description,
  onToggle,
}: {
  checked: boolean
  label: string
  description: string
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full text-left p-4 rounded-xl transition-colors"
      style={{
        background: checked ? 'rgba(108,99,255,0.12)' : 'var(--color-surface-2)',
        border: `1.5px solid ${checked ? 'rgba(108,99,255,0.45)' : 'var(--color-border)'}`,
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 w-4 h-4 rounded flex-shrink-0 flex items-center justify-center"
          style={{
            background: checked ? 'rgba(108,99,255,0.8)' : 'transparent',
            border: `1.5px solid ${checked ? 'rgba(108,99,255,0.8)' : '#5a5f78'}`,
            minWidth: 16,
          }}
        >
          {checked && (
            <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
              <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold" style={{ color: checked ? '#c4c0ff' : '#e8eaf0' }}>{label}</p>
          <p className="text-xs mt-0.5 leading-relaxed" style={{ color: '#8b91a8' }}>{description}</p>
        </div>
      </div>
    </button>
  )
}

export default function UsabilityQuestionnaire({ onSubmit, onSkip }: Props) {
  const [blocks, setBlocks] = useState<UsabilityBlocks>({
    preTesting: false,
    taskScenarios: false,
    thinkAloud: false,
    openFeedback: false,
    observationNotes: false,
    sus: false,
    nps: false,
    postTaskRating: false,
    umuxLite: false,
    ueq: false,
    quis: false,
    pssuq: false,
    attrakDiff: false,
    suprQ: false,
    nasaTlx: false,
    csat: false,
  })
  const [standardizedExpanded, setStandardizedExpanded] = useState(false)

  const toggle = (key: keyof UsabilityBlocks) =>
    setBlocks(prev => ({ ...prev, [key]: !prev[key] }))

  const selectedStandardized = STANDARDIZED_OPTIONS.filter(o => blocks[o.key])
  const anySelected = Object.values(blocks).some(Boolean)

  return (
    <div className="w-full py-4">
      {/* ── Section 1: Generic building blocks ──────────────────────────── */}
      <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#5a5f78' }}>
        Building blocks
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
        {GENERIC_BLOCKS.map(block => (
          <CheckCard
            key={block.key}
            checked={!!blocks[block.key]}
            label={block.label}
            description={block.description}
            onToggle={() => toggle(block.key)}
          />
        ))}
      </div>

      {/* ── Recommendation hint ─────────────────────────────────────────── */}
      <div
        className="flex items-start gap-3 rounded-xl px-4 py-3 mb-5"
        style={{ background: 'rgba(52,211,153,0.08)', border: '1.5px solid rgba(52,211,153,0.25)' }}
      >
        <span className="flex-shrink-0 mt-0.5">💡</span>
        <p className="text-sm leading-relaxed" style={{ color: '#6ee7b7' }}>
          Recommended for most tests: <strong>Task Scenarios + SUS + Open Feedback</strong>
        </p>
      </div>

      {/* ── Section 2: Standardized questionnaires ──────────────────────── */}
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: '#5a5f78' }}>
          Standardized questionnaires
        </p>

        {/* Toggle / summary row */}
        <button
          type="button"
          onClick={() => setStandardizedExpanded(e => !e)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-colors text-sm mb-2"
          style={{
            background: 'var(--color-surface-2)',
            border: `1.5px solid ${standardizedExpanded ? 'rgba(108,99,255,0.4)' : 'var(--color-border)'}`,
            color: selectedStandardized.length > 0 ? '#e8eaf0' : '#5a5f78',
          }}
        >
          <span>
            {selectedStandardized.length === 0
              ? 'Select standardized questionnaires…'
              : selectedStandardized.map(o => o.shortLabel).join(', ')}
          </span>
          <svg
            width="16" height="16" viewBox="0 0 24 24" fill="none"
            style={{ flexShrink: 0, transform: standardizedExpanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
          >
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        {/* Inline expanded list (no absolute positioning) */}
        {standardizedExpanded && (
          <div
            className="rounded-xl overflow-hidden"
            style={{ border: '1.5px solid var(--color-border)' }}
          >
            {STANDARDIZED_OPTIONS.map((option, i) => {
              const checked = !!blocks[option.key]
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => toggle(option.key)}
                  className="w-full text-left flex items-start gap-3 px-4 py-3 transition-colors"
                  style={{
                    background: checked ? 'rgba(108,99,255,0.10)' : 'var(--color-surface)',
                    borderBottom: i < STANDARDIZED_OPTIONS.length - 1 ? '1px solid var(--color-border)' : 'none',
                  }}
                >
                  <div
                    className="mt-0.5 flex-shrink-0 flex items-center justify-center rounded"
                    style={{
                      width: 16,
                      height: 16,
                      minWidth: 16,
                      background: checked ? 'rgba(108,99,255,0.8)' : 'transparent',
                      border: `1.5px solid ${checked ? 'rgba(108,99,255,0.8)' : '#5a5f78'}`,
                    }}
                  >
                    {checked && (
                      <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                        <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <p className="text-sm font-semibold" style={{ color: checked ? '#c4c0ff' : '#e8eaf0' }}>
                        {option.shortLabel}
                      </p>
                      <p className="text-xs" style={{ color: '#5a5f78' }}>{option.label}</p>
                    </div>
                    <p className="text-xs mt-0.5 leading-relaxed" style={{ color: '#8b91a8' }}>{option.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Action buttons ──────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onSkip}
          className="px-5 py-2 text-sm font-medium rounded-xl transition-colors"
          style={{ background: 'transparent', border: '1.5px solid var(--color-border)', color: '#5a5f78' }}
        >
          Skip for now
        </button>
        <button
          type="button"
          onClick={() => anySelected && onSubmit(blocks)}
          disabled={!anySelected}
          className="px-5 py-2 text-sm font-semibold rounded-xl transition-colors"
          style={{
            background: anySelected ? 'rgba(108,99,255,0.85)' : 'rgba(108,99,255,0.2)',
            color: anySelected ? '#fff' : '#5a5f78',
            cursor: anySelected ? 'pointer' : 'not-allowed',
          }}
        >
          Generate questionnaire →
        </button>
      </div>
    </div>
  )
}
