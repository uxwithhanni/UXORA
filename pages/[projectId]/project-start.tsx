import React, { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../../components/AppShell'
import { usePhase } from '../../lib/usePhase'
import { saveQuestionnaire, saveProject } from '../../lib/storage'
import { derivePlanTier, getRecommendedPhases } from '../../lib/project'
import localforage from 'localforage'

// ── Types ─────────────────────────────────────────────────────────────────────
type QuestionType = 'radio' | 'multiselect' | 'text' | 'select' | 'likert' | 'slider'

interface Option {
  value: string
  label: string
  tooltip?: string
  icon?: string
}

interface Question {
  id: string
  label: string
  hint?: string
  type: QuestionType
  required?: boolean
  options?: Option[]
  placeholder?: string
  // Likert
  minLabel?: string
  maxLabel?: string
  stepLabels?: string[]
  // Slider
  sliderMin?: number
  sliderMax?: number
  sliderLabels?: string[]
  // Conditional
  showWhen?: { questionId: string; includes: string | string[] }
}

interface Block {
  id: string
  title: string
  questions: Question[]
}

type Answers = Record<string, string | string[]>

// ── Questionnaire Data ────────────────────────────────────────────────────────
const BLOCKS: Block[] = [
  {
    id: 'business-context',
    title: 'Business Context',
    questions: [
      {
        id: 'market-type',
        label: 'Is your product aimed at businesses or consumers?',
        type: 'radio',
        required: true,
        options: [
          { value: 'b2b', label: 'B2B', tooltip: 'Your customers are companies — they buy your product to use in their business.' },
          { value: 'b2c', label: 'B2C', tooltip: 'Your customers are private individuals using the product in everyday life.' },
          { value: 'b2b2c', label: 'B2B2C', tooltip: 'Sold to businesses, but their employees or end customers are the actual users.' },
          { value: 'internal', label: 'Internal Tool', tooltip: 'The product is used only within your own organisation.' },
        ],
      },
      {
        id: 'product-type',
        label: 'What kind of product are you building?',
        type: 'radio',
        required: true,
        options: [
          { value: 'web-app', label: 'Web Application', tooltip: 'Runs in a browser — users visit a URL, no installation needed.' },
          { value: 'mobile-app', label: 'Mobile App', tooltip: 'Downloaded and installed on a smartphone or tablet.' },
          { value: 'platform', label: 'Platform / Marketplace', tooltip: 'Connects two or more groups — e.g. sellers & buyers, or providers & clients.' },
          { value: 'internal-tool', label: 'Internal Tool / Dashboard', tooltip: 'Used inside your organisation — not released publicly.' },
          { value: 'physical', label: 'Physical / IoT Product', tooltip: 'A hardware product, often connected to software or an app.' },
          { value: 'ai-service', label: 'AI Service / API', tooltip: 'A service other products consume — e.g. a chatbot or data API.' },
        ],
      },
      {
        id: 'industry',
        label: 'Which industry does your product belong to?',
        type: 'select',
        options: [
          { value: 'healthcare', label: 'Healthcare & MedTech' },
          { value: 'fintech', label: 'Finance & FinTech' },
          { value: 'education', label: 'Education & EdTech' },
          { value: 'retail', label: 'Retail & E-Commerce' },
          { value: 'logistics', label: 'Logistics & Supply Chain' },
          { value: 'hr', label: 'HR & Workplace' },
          { value: 'saas', label: 'SaaS / Enterprise Software' },
          { value: 'media', label: 'Media & Entertainment' },
          { value: 'gov', label: 'Public Sector / Government' },
          { value: 'other', label: 'Other' },
        ],
      },
      {
        id: 'is-redesign',
        label: 'Is this a new product or a redesign of something existing?',
        type: 'radio',
        options: [
          { value: 'new',      label: 'New product',     tooltip: 'Starting from scratch — nothing like this exists yet in your organisation.' },
          { value: 'yes',      label: 'Redesign',        tooltip: 'An existing product or system is being improved or rebuilt.' },
          { value: 'extension', label: 'Extension / new feature', tooltip: 'Adding significant new functionality to an existing product.' },
        ],
      },
      {
        id: 'geo-scope',
        label: 'Where will the product be used?',
        hint: 'This affects language, legal requirements, and cultural design decisions.',
        type: 'radio',
        options: [
          { value: 'local',         label: 'Local / regional',          tooltip: 'Used in one city, region, or specific location.' },
          { value: 'national',      label: 'One country',               tooltip: 'Deployed within a single country — one legal framework applies.' },
          { value: 'multi-country', label: 'Multiple countries',        tooltip: 'Different countries with different languages, laws, and user expectations.' },
          { value: 'global',        label: 'Global / worldwide',        tooltip: 'No geographic restriction — must work across many countries and cultures.' },
        ],
      },
    ],
  },
  {
    id: 'target-users',
    title: 'Target Users',
    questions: [
      {
        id: 'user-group',
        label: 'Who are your primary users?',
        hint: 'Select all that apply.',
        type: 'multiselect',
        options: [
          { value: 'end-consumers', label: 'End Consumers', tooltip: 'Private individuals using the product for personal needs.' },
          { value: 'employees', label: 'Employees / Staff', tooltip: 'Workers using the product as part of their job.' },
          { value: 'managers', label: 'Managers / Decision Makers', tooltip: 'People who need overview, reporting, or approval features.' },
          { value: 'admins', label: 'Administrators', tooltip: 'Technical or operational users who configure and maintain the product.' },
          { value: 'developers', label: 'Developers / Engineers', tooltip: 'Technical users who build on or integrate with your product.' },
          { value: 'biz-customers', label: 'Business Customers', tooltip: 'Companies or teams that purchase and deploy your product.' },
        ],
      },
      {
        id: 'consumer-age',
        label: 'Which age groups does your product target?',
        hint: 'Shown because you selected End Consumers.',
        type: 'multiselect',
        showWhen: { questionId: 'user-group', includes: 'end-consumers' },
        options: [
          { value: 'children', label: 'Children (under 12)', tooltip: 'Very simple language, guided flows, parental consent may be required.' },
          { value: 'teens', label: 'Teenagers (12–17)', tooltip: 'Mobile-first, social features, age-appropriate content.' },
          { value: 'young-adults', label: 'Young Adults (18–35)', tooltip: 'Tech-savvy, high expectations for speed and aesthetics.' },
          { value: 'adults', label: 'Adults (36–55)', tooltip: 'Balanced — value clarity and efficiency.' },
          { value: 'seniors', label: 'Seniors (55+)', tooltip: 'Larger text, simple navigation, fewer steps, high contrast.' },
          { value: 'all-ages', label: 'All ages / Mixed', tooltip: 'Design for the widest possible range — accessibility is key.' },
        ],
      },
      {
        id: 'consumer-domain',
        label: 'For which area of life is your product built?',
        hint: 'What context will end consumers use this in?',
        type: 'multiselect',
        showWhen: { questionId: 'user-group', includes: 'end-consumers' },
        options: [
          { value: 'health', label: 'Health & Wellbeing', tooltip: 'Fitness, medical, mental health, or nutrition apps.' },
          { value: 'work', label: 'Work & Productivity', tooltip: 'Tools that help people get things done in their professional life.' },
          { value: 'shopping', label: 'Shopping & Commerce', tooltip: 'Buying products or services online.' },
          { value: 'entertainment', label: 'Entertainment & Media', tooltip: 'Streaming, gaming, news, or social media.' },
          { value: 'education', label: 'Education & Learning', tooltip: 'Courses, tutoring, language learning, or skill building.' },
          { value: 'finance', label: 'Finance & Banking', tooltip: 'Managing money, investments, or insurance.' },
          { value: 'social', label: 'Social & Communication', tooltip: 'Messaging, connecting, or building communities.' },
          { value: 'home', label: 'Home & Family', tooltip: 'Smart home, parenting, household management.' },
          { value: 'travel', label: 'Travel & Mobility', tooltip: 'Navigation, booking, or transport apps.' },
          { value: 'creativity', label: 'Creativity & Hobbies', tooltip: 'Photo editing, music, crafting, or personal projects.' },
        ],
      },
      {
        id: 'user-tech-level',
        label: 'How tech-savvy are your target users?',
        type: 'radio',
        options: [
          { value: 'beginner', label: 'Beginners', tooltip: 'Limited digital experience — need simple, guided interactions.' },
          { value: 'intermediate', label: 'Intermediate', tooltip: 'Comfortable with standard apps, but not technical experts.' },
          { value: 'advanced', label: 'Advanced / Power Users', tooltip: 'Technically skilled — expect efficiency and depth.' },
          { value: 'mixed', label: 'Mixed', tooltip: 'Your product needs to work for both beginners and experts.' },
        ],
      },
      {
        id: 'user-count',
        label: 'How many users do you expect?',
        type: 'slider',
        sliderMin: 0,
        sliderMax: 4,
        sliderLabels: ['< 100', '100–1k', '1k–10k', '10k–100k', '100k+'],
      },
    ],
  },
  {
    id: 'tasks-goals',
    title: 'Tasks & Goals',
    questions: [
      {
        id: 'user-tasks',
        label: 'What are the main goals of this project?',
        hint: 'Select all that apply.',
        type: 'multiselect',
        required: true,
        options: [
          { value: 'new-product',   label: 'Launch a new product',                tooltip: 'Building something from scratch that does not exist yet.' },
          { value: 'redesign',      label: 'Redesign / improve an existing product', tooltip: 'The product exists — the goal is better usability, structure, or look.' },
          { value: 'validate-idea', label: 'Validate an idea or concept',          tooltip: 'Test whether the idea is worth building before investing in development.' },
          { value: 'improve-ux',    label: 'Improve usability or UX quality',      tooltip: 'The product exists but users struggle — improve the experience.' },
          { value: 'conversion',    label: 'Increase conversion or engagement',    tooltip: 'Users are there but drop off — improve flows to retain and convert.' },
          { value: 'internal-tool', label: 'Build an internal tool or dashboard',  tooltip: 'A product used only inside your own organisation.' },
          { value: 'new-platform',  label: 'Expand to a new platform or market',   tooltip: 'Bring an existing product to a new device, region, or audience.' },
          { value: 'mvp',           label: 'Build an MVP',                          tooltip: 'A minimal but working version to test with real users as fast as possible.' },
        ],
      },
      {
        id: 'core-problem',
        label: 'What core problem does your product solve?',
        type: 'text',
        placeholder: 'Describe the main pain point your product addresses…',
      },
      {
        id: 'success-definition',
        label: 'What does success look like for your users?',
        type: 'text',
        placeholder: 'Describe the outcome when your product works perfectly…',
      },
    ],
  },
  {
    id: 'devices-access',
    title: 'Devices & Access',
    questions: [
      {
        id: 'devices',
        label: 'Which devices will users primarily access the product on?',
        hint: 'Select all that apply.',
        type: 'multiselect',
        required: true,
        options: [
          { value: 'desktop', label: 'Desktop / Laptop', tooltip: 'Screen sizes of 13 inches and above.' },
          { value: 'tablet', label: 'Tablet', tooltip: 'Medium-sized touch devices like iPad.' },
          { value: 'mobile', label: 'Smartphone', tooltip: 'Small touch screens — requires mobile-first design.' },
          { value: 'kiosk', label: 'Kiosk / Public Terminal', tooltip: 'Fixed installation — no personal login, must be very intuitive.' },
          { value: 'tv', label: 'Smart TV / Large Screen', tooltip: 'Lean-back usage with remote control navigation.' },
        ],
      },
      {
        id: 'offline-needed',
        label: 'Does the product need to work without internet?',
        type: 'radio',
        options: [
          { value: 'yes-full', label: 'Yes, fully offline', tooltip: 'All features must work without any internet access.' },
          { value: 'yes-partial', label: 'Yes, partially', tooltip: 'Core features work offline; some require internet.' },
          { value: 'no', label: 'No, always online', tooltip: 'Internet is always available — no offline mode needed.' },
          { value: 'unknown', label: 'Not decided yet' },
        ],
      },
      {
        id: 'accessibility',
        label: 'Are there specific accessibility requirements?',
        hint: 'Select all that apply.',
        type: 'multiselect',
        options: [
          { value: 'wcag-aa', label: 'WCAG 2.1 AA', tooltip: 'International standard for accessible digital products.' },
          { value: 'screen-reader', label: 'Screen reader support', tooltip: 'Must work with screen readers like NVDA or VoiceOver.' },
          { value: 'keyboard-nav', label: 'Full keyboard navigation', tooltip: 'Every feature reachable without a mouse.' },
          { value: 'high-contrast', label: 'High contrast mode', tooltip: 'A colour scheme for users with low vision.' },
          { value: 'none', label: 'No specific requirements' },
        ],
      },
    ],
  },
  {
    id: 'timeline',
    title: 'Timeline & Scope',
    questions: [
      {
        id: 'project-duration',
        label: 'How much time is available for this project?',
        hint: 'This shapes how many UX methods and iterations are realistic.',
        type: 'likert',
        required: true,
        stepLabels: ['6 weeks', '3 months', '6 months', '1 year', '2+ years'],
        minLabel: 'Very tight',
        maxLabel: 'Plenty of time',
      },
      {
        id: 'deadline-scope',
        label: 'What needs to be ready in the selected time frame?',
        hint: 'This determines how much of the UX process fits within your timeline.',
        type: 'radio',
        options: [
          {
            value: 'research-only',
            label: 'Research only',
            tooltip: 'Only the discovery and user research phase needs to be done — no designs or prototypes yet.',
          },
          {
            value: 'idea-finalized',
            label: 'Idea finalized',
            tooltip: 'The concept is explored and validated — a clear direction exists, but nothing is built yet.',
          },
          {
            value: 'design-handoff',
            label: 'Design handoff',
            tooltip: 'Designs are ready and handed off to developers — no development in this timeline.',
          },
          {
            value: 'prototype',
            label: 'Tested prototype',
            tooltip: 'A clickable prototype is built and validated with users — no production code needed.',
          },
          {
            value: 'mvp',
            label: 'MVP — core features implemented',
            tooltip: 'A reduced but working product. Development is included — UX must leave enough time for it.',
          },
          {
            value: 'full-product',
            label: 'Full product including development',
            tooltip: 'Everything — design, development, and QA — must be complete. UX time is tightly constrained.',
          },
          {
            value: 'unknown',
            label: 'Not decided yet',
          },
        ],
      },
      {
        id: 'hard-deadline',
        label: 'Do you have a fixed launch date?',
        type: 'radio',
        options: [
          { value: 'yes', label: 'Yes, fixed and non-negotiable' },
          { value: 'flexible', label: 'Flexible / target date', tooltip: 'You have a preferred date but it can shift if needed.' },
          { value: 'no', label: 'No fixed date yet' },
        ],
      },
      {
        id: 'current-phase',
        label: 'Where are you currently in the project?',
        type: 'radio',
        options: [
          { value: 'idea', label: 'Just an idea', tooltip: 'Early concept — nothing has been built yet.' },
          { value: 'research', label: 'Research / discovery', tooltip: 'Exploring the problem space and user needs.' },
          { value: 'concept', label: 'Concept / prototyping', tooltip: 'Working on initial designs or proof of concept.' },
          { value: 'development', label: 'In development', tooltip: 'Engineering is actively building the product.' },
          { value: 'live', label: 'Already live', tooltip: 'The product is in production and being used.' },
        ],
      },
    ],
  },
  {
    id: 'data-security',
    title: 'Data & Security',
    questions: [
      {
        id: 'info-classification',
        label: 'How would you classify the information your product handles?',
        hint: 'This is a standard framework used in many organisations, especially B2B.',
        type: 'radio',
        required: true,
        options: [
          { value: 'public', label: 'Public', tooltip: 'Freely shareable — no access restrictions apply.' },
          { value: 'internal', label: 'Internal', tooltip: 'For employees only — not meant for external parties.' },
          { value: 'confidential', label: 'Confidential', tooltip: 'Sensitive business data — restricted to authorised users.' },
          { value: 'secret', label: 'Secret / Restricted', tooltip: 'Highly sensitive — legal, financial, or personal data with strict access control.' },
        ],
      },
      {
        id: 'personal-data',
        label: 'What kind of personal data will the product process?',
        hint: 'This directly impacts privacy design, consent flows, and security requirements.',
        type: 'radio',
        options: [
          {
            value: 'none',
            label: 'No personal data',
            tooltip: 'Only anonymised or non-personal data — no GDPR obligations.',
          },
          {
            value: 'basic',
            label: 'Basic identifiers',
            tooltip: 'Name, email address, username — standard GDPR compliance required.',
          },
          {
            value: 'extended',
            label: 'Extended profile data',
            tooltip: 'Location, preferences, behaviour, device data — additional privacy considerations.',
          },
          {
            value: 'sensitive',
            label: 'Sensitive personal data',
            tooltip: 'Health, financial, or biometric data — strict GDPR rules and security standards apply.',
          },
          {
            value: 'special',
            label: 'Special categories (GDPR Art. 9)',
            tooltip: 'Race, religion, political views, sexual orientation — highest level of data protection required.',
          },
        ],
      },
      {
        id: 'compliance',
        label: 'Are there any regulations or legal requirements your product must comply with?',
        type: 'text',
        placeholder: 'e.g. GDPR, HIPAA, industry-specific regulations, company security policy… Leave empty if not known.',
      },
    ],
  },
  {
    id: 'team-resources',
    title: 'Team & Resources',
    questions: [
      {
        id: 'team-size',
        label: 'How large is your product team?',
        hint: 'Includes everyone involved — designers, developers, PMs.',
        type: 'likert',
        minLabel: 'Solo / very small',
        maxLabel: 'Large, dedicated team',
        stepLabels: ['Solo', '2–5', '6–15', '16–50', '50+'],
      },
      {
        id: 'ux-experience',
        label: 'Does your team have UX design experience?',
        type: 'radio',
        options: [
          { value: 'dedicated', label: 'Yes, dedicated UX designers', tooltip: 'Professional UX/UI designers are part of the team.' },
          { value: 'some', label: 'Some UX knowledge', tooltip: 'Team members with partial UX skills, but no dedicated designer.' },
          { value: 'none', label: 'No UX experience', tooltip: 'UXORA will guide the process step by step.' },
        ],
      },
      {
        id: 'budget',
        label: 'How much of your project\'s resources can be invested in UX?',
        hint: 'This includes researcher time, participant costs, and tool licences — not overall development budget. A lower investment means fewer methods and less iteration.',
        type: 'likert',
        minLabel: 'Only essentials',
        maxLabel: 'Full UX process',
        stepLabels: ['Minimal', 'Limited', 'Moderate', 'Substantial', 'Full'],
      },
    ],
  },
]

const REQUIRED_IDS = new Set(['market-type', 'product-type', 'user-tasks', 'devices', 'project-duration', 'info-classification'])
const MIN_ANSWERED = 17

function countAnswered(answers: Answers): number {
  let count = 0
  for (const val of Object.values(answers)) {
    if (Array.isArray(val) ? val.length > 0 : val.trim() !== '') count++
  }
  return count
}

function missingRequiredIds(answers: Answers): string[] {
  return Array.from(REQUIRED_IDS).filter(id => {
    const val = answers[id]
    if (!val) return true
    if (Array.isArray(val)) return val.length === 0
    return val.trim() === ''
  })
}

function isQuestionVisible(q: Question, answers: Answers): boolean {
  if (!q.showWhen) return true
  const val = answers[q.showWhen.questionId]
  const targets = Array.isArray(q.showWhen.includes) ? q.showWhen.includes : [q.showWhen.includes]
  if (Array.isArray(val)) return targets.some(t => val.includes(t))
  return targets.includes(val as string)
}

// ── Tooltip ───────────────────────────────────────────────────────────────────
function Tooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  return (
    <div ref={ref} className="relative inline-flex items-center ml-2 flex-shrink-0" style={{ verticalAlign: 'middle' }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-5 h-5 rounded-full flex items-center justify-center transition-colors font-bold"
        style={{
          background: open ? 'var(--color-accent)' : 'rgba(108,99,255,0.25)',
          color: open ? '#fff' : 'var(--color-accent)',
          border: '1.5px solid var(--color-accent)',
          fontSize: '11px',
          lineHeight: 1,
        }}
        aria-label="Show explanation"
      >
        ?
      </button>
      {open && (
        <div
          className="absolute z-50 rounded-xl shadow-xl text-sm"
          style={{
            bottom: 'calc(100% + 8px)',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '240px',
            background: '#1e2235',
            border: '1px solid rgba(108,99,255,0.5)',
            color: '#e8eaf0',
            padding: '12px 14px',
            lineHeight: '1.5',
          }}
        >
          <div
            className="absolute"
            style={{
              bottom: '-5px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: 0,
              height: 0,
              borderLeft: '5px solid transparent',
              borderRight: '5px solid transparent',
              borderTop: '5px solid rgba(108,99,255,0.5)',
            }}
          />
          {text}
        </div>
      )}
    </div>
  )
}

// ── Likert Scale ──────────────────────────────────────────────────────────────
function LikertScale({ question, value, onChange }: {
  question: Question
  value: string
  onChange: (val: string) => void
}) {
  const labels = question.stepLabels ?? []
  const count = labels.length || 5
  const selected = value ? parseInt(value, 10) : null

  return (
    <div className="flex flex-col gap-3 pt-1">
      <div className="flex items-stretch gap-2">
        {Array.from({ length: count }, (_, i) => {
          const step = i + 1
          const isSelected = selected === step
          const label = labels[i] ?? String(step)
          return (
            <button
              key={step}
              type="button"
              onClick={() => onChange(String(step))}
              className="flex-1 flex flex-col items-center gap-1.5 transition-all"
              aria-label={label}
            >
              <span
                className="w-full py-2.5 rounded-xl flex items-center justify-center font-medium transition-all text-xs"
                style={{
                  background: isSelected ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  border: `2px solid ${isSelected ? 'var(--color-accent)' : 'var(--color-border)'}`,
                  color: isSelected ? '#fff' : '#c0c4d6',
                  transform: isSelected ? 'scale(1.05)' : 'scale(1)',
                  boxShadow: isSelected ? '0 0 12px rgba(108,99,255,0.35)' : 'none',
                }}
              >
                {label}
              </span>
            </button>
          )
        })}
      </div>
      <div className="flex justify-between px-1">
        <span className="text-xs" style={{ color: '#8b91a8' }}>{question.minLabel}</span>
        <span className="text-xs" style={{ color: '#8b91a8' }}>{question.maxLabel}</span>
      </div>
    </div>
  )
}

// ── Slider ────────────────────────────────────────────────────────────────────
function SliderField({ question, value, onChange }: {
  question: Question
  value: string
  onChange: (val: string) => void
}) {
  const labels = question.sliderLabels ?? []
  const min = question.sliderMin ?? 0
  const max = question.sliderMax ?? labels.length - 1
  const current = value !== '' ? parseInt(value, 10) : -1

  return (
    <div className="flex flex-col gap-4 pt-1 pb-2">
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={current >= 0 ? current : min}
        onChange={e => onChange(e.target.value)}
        onFocus={e => e.currentTarget.blur()}
        className="w-full h-2 rounded-full appearance-none cursor-pointer"
        style={{
          background: current >= 0
            ? `linear-gradient(to right, var(--color-accent) ${(current / max) * 100}%, var(--color-border) ${(current / max) * 100}%)`
            : 'var(--color-border)',
          outline: 'none',
        }}
      />
      <div className="flex justify-between">
        {labels.map((label, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onChange(String(i))}
            className="flex flex-col items-center gap-1 cursor-pointer transition-colors"
            style={{ flex: 1 }}
          >
            <span
              className="text-xs text-center"
              style={{
                color: current === i ? 'var(--color-accent)' : '#8b91a8',
                fontWeight: current === i ? '600' : '400',
              }}
            >
              {label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Single Question Field ─────────────────────────────────────────────────────
function QuestionField({ question, value, onChange }: {
  question: Question
  value: string | string[]
  onChange: (val: string | string[]) => void
}) {
  const strVal = typeof value === 'string' ? value : ''
  const arrVal = Array.isArray(value) ? value : []

  if (question.type === 'likert') {
    return <LikertScale question={question} value={strVal} onChange={onChange} />
  }

  if (question.type === 'slider') {
    return <SliderField question={question} value={strVal} onChange={onChange} />
  }

  if (question.type === 'radio') {
    return (
      <div className="flex flex-col gap-2.5">
        {question.options?.map(opt => (
          <div
            key={opt.value}
            role="radio"
            aria-checked={strVal === opt.value}
            onClick={() => onChange(opt.value)}
            className="flex items-center gap-3 px-4 py-3.5 rounded-xl cursor-pointer transition-all select-none"
            style={{
              background: strVal === opt.value ? 'rgba(108,99,255,0.12)' : 'var(--color-surface-2)',
              border: `1.5px solid ${strVal === opt.value ? 'var(--color-accent)' : 'var(--color-border)'}`,
            }}
          >
            <span
              className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center"
              style={{
                border: `2px solid ${strVal === opt.value ? 'var(--color-accent)' : '#5a5f78'}`,
              }}
            >
              {strVal === opt.value && (
                <span className="w-2 h-2 rounded-full" style={{ background: 'var(--color-accent)' }} />
              )}
            </span>
            <span className="text-sm flex-1" style={{ color: strVal === opt.value ? '#e8eaf0' : '#c0c4d6' }}>
              {opt.label}
            </span>
            {opt.tooltip && <Tooltip text={opt.tooltip} />}
          </div>
        ))}
      </div>
    )
  }

  if (question.type === 'multiselect') {
    return (
      <div className="flex flex-col gap-2.5">
        {question.options?.map(opt => {
          const checked = arrVal.includes(opt.value)
          return (
            <div
              key={opt.value}
              role="checkbox"
              aria-checked={checked}
              onClick={() => onChange(checked ? arrVal.filter(v => v !== opt.value) : [...arrVal, opt.value])}
              className="flex items-center gap-3 px-4 py-3.5 rounded-xl cursor-pointer transition-all select-none"
              style={{
                background: checked ? 'rgba(108,99,255,0.12)' : 'var(--color-surface-2)',
                border: `1.5px solid ${checked ? 'var(--color-accent)' : 'var(--color-border)'}`,
              }}
            >
              <span
                className="flex-shrink-0 w-4 h-4 rounded flex items-center justify-center"
                style={{
                  background: checked ? 'var(--color-accent)' : 'transparent',
                  border: `2px solid ${checked ? 'var(--color-accent)' : '#5a5f78'}`,
                }}
              >
                {checked && (
                  <svg width="9" height="7" viewBox="0 0 9 7" fill="none">
                    <path d="M1 3.5L3.5 6L8 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span className="text-sm flex-1" style={{ color: checked ? '#e8eaf0' : '#c0c4d6' }}>
                {opt.label}
              </span>
              {opt.tooltip && <Tooltip text={opt.tooltip} />}
            </div>
          )
        })}
      </div>
    )
  }

  if (question.type === 'select') {
    return (
      <select
        value={strVal}
        onChange={e => onChange(e.target.value)}
        className="w-full px-4 py-3.5 rounded-xl text-sm transition-colors"
        style={{
          background: 'var(--color-surface-2)',
          border: `1.5px solid ${strVal ? 'var(--color-accent)' : 'var(--color-border)'}`,
          color: strVal ? '#e8eaf0' : '#8b91a8',
          outline: 'none',
        }}
      >
        <option value="">Select an option…</option>
        {question.options?.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    )
  }

  if (question.type === 'text') {
    return (
      <textarea
        value={strVal}
        onChange={e => onChange(e.target.value)}
        placeholder={question.placeholder}
        rows={3}
        className="w-full px-4 py-3.5 rounded-xl text-sm resize-none transition-colors"
        style={{
          background: 'var(--color-surface-2)',
          border: `1.5px solid ${strVal ? 'var(--color-accent)' : 'var(--color-border)'}`,
          color: '#e8eaf0',
          outline: 'none',
        }}
      />
    )
  }

  return null
}

// ── Block View ────────────────────────────────────────────────────────────────
function BlockView({ block, answers, onAnswer }: {
  block: Block
  answers: Answers
  onAnswer: (qId: string, val: string | string[]) => void
}) {
  const visibleQuestions = block.questions.filter(q => isQuestionVisible(q, answers))

  return (
    <div className="flex flex-col gap-8">
      {visibleQuestions.map((q, idx) => (
        <div key={q.id}>
          {idx > 0 && (
            <div className="mb-8" style={{ height: '1px', background: 'var(--color-border)' }} />
          )}
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <p className="text-sm font-semibold leading-snug" style={{ color: '#e8eaf0' }}>
                  {q.label}
                  {q.required && (
                    <span className="ml-1 text-xs font-bold" style={{ color: 'var(--color-accent)' }}>*</span>
                  )}
                </p>
                {q.hint && (
                  <p className="text-xs mt-1" style={{ color: '#8b91a8' }}>{q.hint}</p>
                )}
              </div>
            </div>
            <QuestionField
              question={q}
              value={answers[q.id] ?? (q.type === 'multiselect' ? [] : '')}
              onChange={val => onAnswer(q.id, val)}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Progress Bar ──────────────────────────────────────────────────────────────
function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.round(((current + 1) / total) * 100)
  return (
    <div className="flex items-center gap-3 mb-8">
      <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--color-border)' }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: 'var(--color-accent)' }}
        />
      </div>
      <span className="text-xs tabular-nums" style={{ color: '#8b91a8' }}>
        {current + 1} / {total}
      </span>
    </div>
  )
}

// ── Insufficient Modal ────────────────────────────────────────────────────────
function InsufficientModal({ answered, onKickOff, onGeneric, onClose }: {
  answered: number
  onKickOff: () => void
  onGeneric: () => void
  onClose: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.65)' }}
      onClick={onClose}
    >
      <div
        className="rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-5"
          style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.4)' }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
              stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold mb-2" style={{ color: '#e8eaf0' }}>
          Not enough information
        </h3>
        <p className="text-sm mb-6 leading-relaxed" style={{ color: '#8b91a8' }}>
          You answered <strong style={{ color: '#e8eaf0' }}>{answered}</strong> of the minimum{' '}
          <strong style={{ color: '#e8eaf0' }}>{MIN_ANSWERED}</strong> questions needed for an individual project plan.
          <br /><br />
          How would you like to continue?
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={onKickOff}
            className="w-full px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
            style={{ background: 'var(--color-accent)', color: '#fff' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
          >
            Jump to Project Kick Off
          </button>
          <button
            onClick={onGeneric}
            className="w-full px-5 py-3 rounded-xl text-sm font-medium transition-colors"
            style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: '#e8eaf0' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
          >
            Generate Generic Project Plan
          </button>
          <button
            onClick={onClose}
            className="w-full px-5 py-2 rounded-xl text-sm transition-colors"
            style={{ color: '#8b91a8' }}
          >
            Go back and answer more questions
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProjectStartPage() {
  const { project, loading, completePhase, addEntry, appendPhases } = usePhase('project-start')
  const router = useRouter()
  const projectId = router.query.projectId as string
  const scrollRef = useRef<HTMLDivElement>(null)

  // step: 'name' → 'choice' → 'questionnaire'
  const [step, setStep] = useState<'name' | 'choice' | 'questionnaire'>('name')
  const [projectName, setProjectName] = useState('')
  const [blockIndex, setBlockIndex] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [showInsufficient, setShowInsufficient] = useState(false)

  // Pre-fill name from existing project once loaded, and skip name step if name already set
  const stepInitialized = useRef(false)
  useEffect(() => {
    if (!project || stepInitialized.current) return
    stepInitialized.current = true
    if (project.name) {
      setProjectName(project.name)
      setStep('choice')
    }
  }, [project])

  const currentBlock = BLOCKS[blockIndex]
  const isLastBlock = blockIndex === BLOCKS.length - 1
  const isFirstBlock = blockIndex === 0

  function scrollToTop() {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }

  async function handleSaveName() {
    const name = projectName.trim()
    if (!name) return
    if (project) {
      await saveProject({ ...project, name, updatedAt: new Date().toISOString() })
    }
    setStep('choice')
    scrollToTop()
  }

  function setAnswer(qId: string, val: string | string[]) {
    setAnswers(prev => ({ ...prev, [qId]: val }))
  }

  function handleNext() {
    setBlockIndex(i => Math.min(i + 1, BLOCKS.length - 1))
    scrollToTop()
  }

  function handlePrev() {
    setBlockIndex(i => Math.max(i - 1, 0))
    scrollToTop()
  }

  function handleSkip() {
    setBlockIndex(i => Math.min(i + 1, BLOCKS.length - 1))
    scrollToTop()
  }

  async function handleSubmit() {
    const answered = countAnswered(answers)
    const missing = missingRequiredIds(answers)
    if (answered < MIN_ANSWERED || missing.length > 0) {
      setShowInsufficient(true)
      return
    }
    await saveQuestionnaire(projectId, answers)
    await addEntry({ role: 'user', content: JSON.stringify(answers) })
    // Unlock recommended phases immediately so they appear in the sidebar
    const tier = derivePlanTier(answers)
    await appendPhases(getRecommendedPhases(tier))
    await completePhase('project-plan')
  }

  async function handleKickOff() {
    setShowInsufficient(false)
    await saveQuestionnaire(projectId, answers)
    await addEntry({ role: 'user', content: JSON.stringify(answers) })
    await completePhase('kick-off')
  }

  async function handleGenericPlan() {
    setShowInsufficient(false)
    await localforage.setItem(`generic-plan:${projectId}`, true)
    router.push(`/${projectId}/project-plan`)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
        <span className="text-sm" style={{ color: '#8b91a8' }}>Loading…</span>
      </div>
    )
  }

  return (
    <AppShell crumbs={[...(project?.name ? [{ label: project.name }] : []), { label: 'Project Start' }]}>
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-8 py-10"
        style={{ overflowAnchor: 'none' } as React.CSSProperties}
      >
        <div className="max-w-xl mx-auto w-full">

          {/* ── Step: Project Name ── */}
          {step === 'name' && (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold mb-1.5" style={{ color: '#e8eaf0' }}>Welcome to UXORA 👋</h1>
                <p className="text-sm" style={{ color: '#8b91a8' }}>Let's start by giving your project a name.</p>
              </div>
              <div
                className="rounded-2xl p-8 mb-6"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
              >
                <label className="block text-sm font-semibold mb-3" style={{ color: '#e8eaf0' }}>
                  Project name
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveName() }}
                  placeholder="e.g. My App, Customer Portal, …"
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none"
                  style={{
                    background: 'var(--color-surface-2)',
                    border: '1.5px solid var(--color-border)',
                    color: '#e8eaf0',
                  }}
                  onFocus={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                  onBlur={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                />
              </div>
              <button
                onClick={handleSaveName}
                disabled={!projectName.trim()}
                className="w-full px-6 py-3 rounded-xl text-sm font-semibold"
                style={{
                  background: projectName.trim() ? 'var(--color-accent)' : 'var(--color-surface-2)',
                  color: projectName.trim() ? '#fff' : '#5a5f78',
                  cursor: projectName.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                Continue →
              </button>
            </>
          )}

          {/* ── Step: Plan Type Choice ── */}
          {step === 'choice' && (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold mb-1.5" style={{ color: '#e8eaf0' }}>
                  {project?.name ? `${project.name} — Project Setup` : 'How would you like to plan?'}
                </h1>
                <p className="text-sm" style={{ color: '#8b91a8' }}>
                  Choose between a personalised individual plan or a ready-made generic plan.
                </p>
              </div>
              <div className="flex flex-col gap-4">
                <button
                  onClick={() => { setStep('questionnaire'); scrollToTop() }}
                  className="rounded-2xl p-6 text-left"
                  style={{ background: 'var(--color-surface)', border: '1.5px solid rgba(108,99,255,0.4)', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.4)')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">📋</span>
                    <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>Individual Project Plan</h2>
                  </div>
                  <p className="text-sm" style={{ color: '#8b91a8' }}>
                    Answer a few questions about your project. UXORA generates a personalised plan tailored to your scope, team, and timeline.
                  </p>
                </button>

                <button
                  onClick={handleGenericPlan}
                  className="rounded-2xl p-6 text-left"
                  style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">🗺️</span>
                    <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>Generic Project Plan</h2>
                  </div>
                  <p className="text-sm" style={{ color: '#8b91a8' }}>
                    Get a ready-made 5-phase design thinking plan (Understand → Define → Ideation → Design → Testing) with recommended methods. No configuration needed.
                  </p>
                </button>
              </div>
            </>
          )}

          {/* ── Step: Questionnaire ── */}
          {step === 'questionnaire' && (
            <>
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-2xl font-bold mb-1.5" style={{ color: '#e8eaf0' }}>
                  Project Start
                </h1>
                <p className="text-sm" style={{ color: '#8b91a8' }}>
                  Help UXORA understand your project so we can build a plan that truly fits.
                </p>
              </div>

              {/* Progress */}
              <ProgressBar current={blockIndex} total={BLOCKS.length} />

          {/* Block Card */}
          <div
            className="rounded-2xl p-8 mb-8"
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div className="flex items-center gap-3 mb-8">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0"
                style={{ background: 'rgba(108,99,255,0.2)', color: 'var(--color-accent)' }}
              >
                {blockIndex + 1}
              </span>
              <h2 className="text-base font-semibold" style={{ color: '#e8eaf0' }}>
                {currentBlock.title}
              </h2>
            </div>

            <BlockView block={currentBlock} answers={answers} onAnswer={setAnswer} />
          </div>

          {/* Navigation — last block */}
          {isLastBlock ? (
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={handleKickOff}
                className="px-5 py-3 rounded-xl text-sm font-medium transition-colors"
                style={{
                  background: 'var(--color-surface-2)',
                  border: '1.5px solid var(--color-border)',
                  color: '#c0c4d6',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--color-accent)'
                  e.currentTarget.style.color = '#e8eaf0'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--color-border)'
                  e.currentTarget.style.color = '#c0c4d6'
                }}
              >
                Project Kick Off
              </button>
              <button
                onClick={handleSubmit}
                className="px-6 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
                style={{ background: 'var(--color-accent)', color: '#fff' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
              >
                Submit
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          ) : (
            /* Navigation — normal blocks */
            <div className="flex items-center justify-between gap-3">

              {/* Far left: Skip (tertiary text button) */}
              <button
                onClick={handleSkip}
                className="text-sm transition-colors px-1 py-3"
                style={{ color: '#8b91a8' }}
                onMouseEnter={e => (e.currentTarget.style.color = '#c0c4d6')}
                onMouseLeave={e => (e.currentTarget.style.color = '#8b91a8')}
              >
                Skip
              </button>

              {/* Right: Previous | Next segmented group */}
              <div className="flex items-stretch rounded-xl overflow-hidden"
                style={{ border: '1.5px solid var(--color-border)' }}>
                <button
                  onClick={handlePrev}
                  disabled={isFirstBlock}
                  className="px-4 py-2.5 text-sm font-medium transition-colors flex items-center gap-1.5"
                  style={{
                    background: 'var(--color-surface-2)',
                    color: isFirstBlock ? '#3a3f58' : '#c0c4d6',
                    borderRight: '1.5px solid var(--color-border)',
                    cursor: isFirstBlock ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={e => { if (!isFirstBlock) e.currentTarget.style.color = '#e8eaf0' }}
                  onMouseLeave={e => { if (!isFirstBlock) e.currentTarget.style.color = '#c0c4d6' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Back
                </button>
                <button
                  onClick={handleNext}
                  className="px-5 py-2.5 text-sm font-semibold transition-colors flex items-center gap-1.5"
                  style={{ background: 'var(--color-accent)', color: '#fff' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
                >
                  Next
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </div>
            </div>
          )}
            </>
          )}

        </div>
      </div>

      {showInsufficient && (
        <InsufficientModal
          answered={countAnswered(answers)}
          onKickOff={handleKickOff}
          onGeneric={handleGenericPlan}
          onClose={() => setShowInsufficient(false)}
        />
      )}
    </AppShell>
  )
}
