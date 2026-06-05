import React, { useState } from 'react'
import type { DesignQuestionnaireAnswers } from '../types/project'

interface Props {
  onSubmit: (answers: DesignQuestionnaireAnswers) => void
  onSkip: () => void
}

const EMPTY: DesignQuestionnaireAnswers = {
  whatToDesign: '',
  whoUsesIt: '',
  problemsToSolve: '',
  tasksInArea: '',
  specificElements: '',
  arrangementPreferences: '',
  designRequirements: '',
  proposalForm: '',
  useStyleGuide: '',
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  borderRadius: 12,
  border: '1px solid var(--color-border)',
  background: 'var(--color-surface-2)',
  color: 'var(--color-text)',
  padding: '12px 14px',
  outline: 'none',
  fontSize: 14,
}

const SKIP_STYLE: React.CSSProperties = {
  borderRadius: 999,
  border: '1px solid var(--color-border)',
  background: 'transparent',
  color: 'var(--color-muted)',
  fontSize: 12,
  fontWeight: 600,
  padding: '6px 10px',
  cursor: 'pointer',
}

const fields: Array<{
  key: keyof Omit<DesignQuestionnaireAnswers, 'useStyleGuide'>
  label: string
  placeholder: string
}> = [
  {
    key: 'whatToDesign',
    label: 'What exactly should be designed?',
    placeholder: 'e.g., login, onboarding, homepage, dashboard, profile area, admin area',
  },
  {
    key: 'whoUsesIt',
    label: 'Who uses the function?',
    placeholder: 'e.g., Beginners, advanced users, experts',
  },
  {
    key: 'problemsToSolve',
    label: 'Which problems or needs is the function supposed to solve?',
    placeholder: 'Describe the user problem or need',
  },
  {
    key: 'tasksInArea',
    label: 'Which tasks should be solved in this area?',
    placeholder: 'e.g., change rights, add users, create dashboard, share element, favourite',
  },
  {
    key: 'specificElements',
    label: 'Which specific elements should be present?',
    placeholder: 'e.g., search field, filter, call-to-action button',
  },
  {
    key: 'arrangementPreferences',
    label: 'Are there specific preferences for the arrangement of elements and functions?',
    placeholder: 'e.g., CTA button at the bottom right',
  },
  {
    key: 'designRequirements',
    label: 'Should special design requirements be considered?',
    placeholder: 'e.g., Accessibility, WCAG, specific colours',
  },
  {
    key: 'proposalForm',
    label: 'In what form would you like to receive your proposal?',
    placeholder: 'e.g., Wireframe, mockup, individual screens, flows',
  },
]

export default function DesignQuestionnaire({ onSubmit, onSkip }: Props) {
  const [answers, setAnswers] = useState<DesignQuestionnaireAnswers>(EMPTY)

  function set(key: keyof DesignQuestionnaireAnswers, value: string) {
    setAnswers(prev => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    onSubmit(answers)
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p className="text-sm" style={{ color: 'var(--color-muted)', margin: 0 }}>
        Before we start, I need some information to generate design proposals for you. Skip any question that does not apply.
      </p>

      {fields.map(field => (
        <div key={field.key}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <label className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
              {field.label}
            </label>
            <button type="button" style={SKIP_STYLE} onClick={() => set(field.key, '')}>
              Skip
            </button>
          </div>
          <input
            type="text"
            value={answers[field.key] as string}
            onChange={e => set(field.key, e.target.value)}
            placeholder={field.placeholder}
            style={INPUT_STYLE}
          />
        </div>
      ))}

      <div>
        <p className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
          Do you want me to create the design proposals in your style guide?
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          {(['yes', 'no'] as const).map(option => (
            <button
              key={option}
              type="button"
              onClick={() => set('useStyleGuide', option)}
              style={{
                padding: '8px 22px',
                borderRadius: 999,
                border: `1.5px solid ${answers.useStyleGuide === option ? 'var(--color-accent)' : 'var(--color-border)'}`,
                background: answers.useStyleGuide === option ? 'rgba(108,99,255,0.15)' : 'transparent',
                color: answers.useStyleGuide === option ? 'var(--color-accent)' : 'var(--color-muted)',
                fontWeight: 600,
                fontSize: 13,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {option.charAt(0).toUpperCase() + option.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
        <button
          type="submit"
          style={{
            flex: 1,
            padding: '12px 20px',
            borderRadius: 12,
            border: 'none',
            background: 'var(--color-accent)',
            color: '#fff',
            fontWeight: 700,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Generate design
        </button>
        <button
          type="button"
          onClick={onSkip}
          style={{
            padding: '12px 20px',
            borderRadius: 12,
            border: '1px solid var(--color-border)',
            background: 'transparent',
            color: 'var(--color-muted)',
            fontWeight: 600,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          Skip
        </button>
      </div>
    </form>
  )
}
