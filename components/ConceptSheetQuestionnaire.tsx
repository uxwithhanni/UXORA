import React, { useState } from 'react'
import type { ConceptSheetAnswers } from '../types/project'

interface Props {
  onSubmit: (answers: ConceptSheetAnswers) => void
  onSkip: () => void
}

type TargetGroup = ConceptSheetAnswers['targetGroups'][number]

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  borderRadius: 12,
  border: '1px solid var(--color-border)',
  background: 'var(--color-surface-2)',
  color: 'var(--color-text)',
  padding: '12px 14px',
  outline: 'none',
}

const TEXTAREA_STYLE: React.CSSProperties = {
  ...INPUT_STYLE,
  minHeight: 112,
  resize: 'vertical',
}

const SECONDARY_BUTTON_STYLE: React.CSSProperties = {
  borderRadius: 999,
  border: '1px solid var(--color-border)',
  background: 'transparent',
  color: 'var(--color-muted)',
  fontSize: 12,
  fontWeight: 600,
  padding: '6px 10px',
}

const ADD_BUTTON_STYLE: React.CSSProperties = {
  ...SECONDARY_BUTTON_STYLE,
  color: 'var(--color-accent)',
}

const EMPTY_ANSWERS: ConceptSheetAnswers = {
  productName: '',
  summary: '',
  problems: '',
  targetGroups: [{ type: 'Primary', description: '' }],
  needs: [''],
  painPoints: [''],
  goals: '',
  coreBenefit: '',
  betterThan: '',
  firstContact: '',
  primaryUseCases: '',
  secondaryUseCases: '',
  mainFunctions: '',
  corporateObjectives: '',
  kpis: '',
  technicalDependencies: '',
  assumptions: '',
  risks: '',
}

function trimList(values: string[]) {
  return values.map(value => value.trim()).filter(Boolean)
}

function addBullet(value: string) {
  return value.trim() ? `${value}\n• ` : '• '
}

function SectionHeader({ title, onSkip, onAddLine, skipLabel, addLabel }: { title: string; onSkip?: () => void; onAddLine?: () => void; skipLabel?: string; addLabel?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-2">
      <label className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>
        {title}
      </label>
      <div className="flex items-center gap-2">
        {onAddLine && (
          <button type="button" aria-label={addLabel ?? `Add line to ${title}`} onClick={onAddLine} style={ADD_BUTTON_STYLE}>
            +
          </button>
        )}
        {onSkip && (
          <button type="button" aria-label={skipLabel ?? `Skip ${title}`} onClick={onSkip} style={SECONDARY_BUTTON_STYLE}>
            Skip
          </button>
        )}
      </div>
    </div>
  )
}

function updateList(values: string[], index: number, next: string) {
  return values.map((value, valueIndex) => (valueIndex === index ? next : value))
}

function updateTargetGroups(values: TargetGroup[], index: number, field: keyof TargetGroup, next: string) {
  return values.map((value, valueIndex) => (valueIndex === index ? { ...value, [field]: next } : value))
}

export default function ConceptSheetQuestionnaire({ onSubmit, onSkip }: Props) {
  const [answers, setAnswers] = useState<ConceptSheetAnswers>(EMPTY_ANSWERS)

  const submit = () => {
    onSubmit({
      ...answers,
      productName: answers.productName.trim(),
      summary: answers.summary.trim(),
      problems: answers.problems.trim(),
      targetGroups: answers.targetGroups
        .map(group => ({ type: group.type.trim() || 'Primary', description: group.description.trim() }))
        .filter(group => group.description),
      needs: trimList(answers.needs),
      painPoints: trimList(answers.painPoints),
      goals: answers.goals.trim(),
      coreBenefit: answers.coreBenefit.trim(),
      betterThan: answers.betterThan.trim(),
      firstContact: answers.firstContact.trim(),
      primaryUseCases: answers.primaryUseCases.trim(),
      secondaryUseCases: answers.secondaryUseCases.trim(),
      mainFunctions: answers.mainFunctions.trim(),
      corporateObjectives: answers.corporateObjectives.trim(),
      kpis: answers.kpis.trim(),
      technicalDependencies: answers.technicalDependencies.trim(),
      assumptions: answers.assumptions.trim(),
      risks: answers.risks.trim(),
    })
  }

  return (
    <div className="rounded-2xl overflow-hidden mt-1" style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
      <div className="flex items-center justify-between gap-4 px-5 py-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
        <div>
          <h2 className="text-base font-bold" style={{ color: 'var(--color-text)' }}>Questionnaire</h2>
          <p className="text-xs mt-1" style={{ color: 'var(--color-muted)' }}>Capture your idea with the concept sheet.</p>
        </div>
        <button type="button" onClick={onSkip} style={SECONDARY_BUTTON_STYLE}>
          Skip questionnaire
        </button>
      </div>

      <div className="px-5 py-5 flex flex-col gap-5">
        <div>
          <label htmlFor="concept-product-name" className="block text-sm font-semibold mb-2" style={{ color: 'var(--color-text)' }}>
            Product name / Working title
          </label>
          <input
            id="concept-product-name"
            aria-label="Product name / Working title"
            value={answers.productName}
            onChange={event => setAnswers(prev => ({ ...prev, productName: event.target.value }))}
            placeholder="Type for answer"
            style={INPUT_STYLE}
          />
        </div>

        <div>
          <SectionHeader title="Summarize your product in 2-3 sentences" onSkip={() => setAnswers(prev => ({ ...prev, summary: '' }))} />
          <textarea
            aria-label="Summarize your product in 2-3 sentences"
            value={answers.summary}
            onChange={event => setAnswers(prev => ({ ...prev, summary: event.target.value }))}
            placeholder="Type for answer"
            style={TEXTAREA_STYLE}
          />
        </div>

        <div>
          <SectionHeader title="Which problems should be solved?" onSkip={() => setAnswers(prev => ({ ...prev, problems: '' }))} />
          <textarea
            aria-label="Which problems should be solved?"
            value={answers.problems}
            onChange={event => setAnswers(prev => ({ ...prev, problems: event.target.value }))}
            placeholder="Type for answer"
            style={TEXTAREA_STYLE}
          />
        </div>

        <div>
          <SectionHeader title="For whom is the product relevant? (Target groups)" onSkip={() => setAnswers(prev => ({ ...prev, targetGroups: [{ type: 'Primary', description: '' }] }))} />
          <div className="flex flex-col gap-3">
            {answers.targetGroups.map((group, index) => (
              <div key={`${group.type}-${index}`} className="rounded-xl p-3 flex flex-col gap-3" style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-muted)' }}>Target group</span>
                  {answers.targetGroups.length > 1 && (
                    <button
                      type="button"
                      aria-label={`Remove target group ${index + 1}`}
                      onClick={() => setAnswers(prev => ({ ...prev, targetGroups: prev.targetGroups.filter((_, rowIndex) => rowIndex !== index) }))}
                      style={SECONDARY_BUTTON_STYLE}
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-[160px_minmax(0,1fr)]">
                  <select
                    aria-label={`Target group ${index + 1} type`}
                    value={group.type}
                    onChange={event => setAnswers(prev => ({ ...prev, targetGroups: updateTargetGroups(prev.targetGroups, index, 'type', event.target.value) }))}
                    style={INPUT_STYLE}
                  >
                    <option value="Primary">Primary</option>
                    <option value="Secondary">Secondary</option>
                    <option value="Tertiary">Tertiary</option>
                  </select>
                  <input
                    aria-label={`Target group ${index + 1} description`}
                    value={group.description}
                    onChange={event => setAnswers(prev => ({ ...prev, targetGroups: updateTargetGroups(prev.targetGroups, index, 'description', event.target.value) }))}
                    placeholder="Type for answer"
                    style={INPUT_STYLE}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAnswers(prev => ({ ...prev, targetGroups: [...prev.targetGroups, { type: 'Secondary', description: '' }] }))}
              style={ADD_BUTTON_STYLE}
            >
              Add another target group
            </button>
          </div>
        </div>

        <div>
          <SectionHeader title="Needs" />
          <div className="flex flex-col gap-3">
            {answers.needs.map((need, index) => (
              <div key={`need-${index}`} className="flex items-center gap-3">
                <input
                  aria-label={`Need ${index + 1}`}
                  value={need}
                  onChange={event => setAnswers(prev => ({ ...prev, needs: updateList(prev.needs, index, event.target.value) }))}
                  placeholder="Type for answer"
                  style={INPUT_STYLE}
                />
                {answers.needs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove need ${index + 1}`}
                    onClick={() => setAnswers(prev => ({ ...prev, needs: prev.needs.filter((_, itemIndex) => itemIndex !== index) }))}
                    style={SECONDARY_BUTTON_STYLE}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => setAnswers(prev => ({ ...prev, needs: [...prev.needs, ''] }))} style={ADD_BUTTON_STYLE}>
              Add another need
            </button>
          </div>
        </div>

        <div>
          <SectionHeader title="Pain Points" />
          <div className="flex flex-col gap-3">
            {answers.painPoints.map((painPoint, index) => (
              <div key={`pain-point-${index}`} className="flex items-center gap-3">
                <input
                  aria-label={`Pain Point ${index + 1}`}
                  value={painPoint}
                  onChange={event => setAnswers(prev => ({ ...prev, painPoints: updateList(prev.painPoints, index, event.target.value) }))}
                  placeholder="Type for answer"
                  style={INPUT_STYLE}
                />
                {answers.painPoints.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove pain point ${index + 1}`}
                    onClick={() => setAnswers(prev => ({ ...prev, painPoints: prev.painPoints.filter((_, itemIndex) => itemIndex !== index) }))}
                    style={SECONDARY_BUTTON_STYLE}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => setAnswers(prev => ({ ...prev, painPoints: [...prev.painPoints, ''] }))} style={ADD_BUTTON_STYLE}>
              Add another pain point
            </button>
          </div>
        </div>

        <div>
          <SectionHeader title="What goals should be achieved with the product?" onSkip={() => setAnswers(prev => ({ ...prev, goals: '' }))} onAddLine={() => setAnswers(prev => ({ ...prev, goals: addBullet(prev.goals) }))} />
          <textarea aria-label="What goals should be achieved with the product?" value={answers.goals} onChange={event => setAnswers(prev => ({ ...prev, goals: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="What is the core benefit for the user?" onSkip={() => setAnswers(prev => ({ ...prev, coreBenefit: '' }))} />
          <textarea aria-label="What is the core benefit for the user?" value={answers.coreBenefit} onChange={event => setAnswers(prev => ({ ...prev, coreBenefit: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Why is this solution better than other alternatives?" onSkip={() => setAnswers(prev => ({ ...prev, betterThan: '' }))} />
          <textarea aria-label="Why is this solution better than other alternatives?" value={answers.betterThan} onChange={event => setAnswers(prev => ({ ...prev, betterThan: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="How does the user come into contact with the product for the first time?" onSkip={() => setAnswers(prev => ({ ...prev, firstContact: '' }))} />
          <textarea aria-label="How does the user come into contact with the product for the first time?" value={answers.firstContact} onChange={event => setAnswers(prev => ({ ...prev, firstContact: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Which specific primary use cases does the product include?" onSkip={() => setAnswers(prev => ({ ...prev, primaryUseCases: '' }))} onAddLine={() => setAnswers(prev => ({ ...prev, primaryUseCases: addBullet(prev.primaryUseCases) }))} />
          <textarea aria-label="Which specific primary use cases does the product include?" value={answers.primaryUseCases} onChange={event => setAnswers(prev => ({ ...prev, primaryUseCases: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Which specific secondary use cases does the product include?" onSkip={() => setAnswers(prev => ({ ...prev, secondaryUseCases: '' }))} />
          <textarea aria-label="Which specific secondary use cases does the product include?" value={answers.secondaryUseCases} onChange={event => setAnswers(prev => ({ ...prev, secondaryUseCases: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Which specific main functions should the product include?" onSkip={() => setAnswers(prev => ({ ...prev, mainFunctions: '' }))} onAddLine={() => setAnswers(prev => ({ ...prev, mainFunctions: addBullet(prev.mainFunctions) }))} />
          <textarea aria-label="Which specific main functions should the product include?" value={answers.mainFunctions} onChange={event => setAnswers(prev => ({ ...prev, mainFunctions: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="What corporate objectives does the product pursue?" onSkip={() => setAnswers(prev => ({ ...prev, corporateObjectives: '' }))} onAddLine={() => setAnswers(prev => ({ ...prev, corporateObjectives: addBullet(prev.corporateObjectives) }))} />
          <textarea aria-label="What corporate objectives does the product pursue?" value={answers.corporateObjectives} onChange={event => setAnswers(prev => ({ ...prev, corporateObjectives: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="With the help of which metrics (KPIs) should the success of the product be measured?" onSkip={() => setAnswers(prev => ({ ...prev, kpis: '' }))} />
          <textarea aria-label="With the help of which metrics (KPIs) should the success of the product be measured?" value={answers.kpis} onChange={event => setAnswers(prev => ({ ...prev, kpis: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Are there technical dependencies? (e.g., connection to other systems, data sources, etc.)" onSkip={() => setAnswers(prev => ({ ...prev, technicalDependencies: '' }))} onAddLine={() => setAnswers(prev => ({ ...prev, technicalDependencies: addBullet(prev.technicalDependencies) }))} />
          <textarea aria-label="Are there technical dependencies? (e.g., connection to other systems, data sources, etc.)" value={answers.technicalDependencies} onChange={event => setAnswers(prev => ({ ...prev, technicalDependencies: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Are there important assumptions on which the product is based? (Assumptions that have not yet been concretely confirmed or denied by users)" onSkip={() => setAnswers(prev => ({ ...prev, assumptions: '' }))} />
          <textarea aria-label="Are there important assumptions on which the product is based? (Assumptions that have not yet been concretely confirmed or denied by users)" value={answers.assumptions} onChange={event => setAnswers(prev => ({ ...prev, assumptions: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>

        <div>
          <SectionHeader title="Which risks can currently be identified? (Uncertainties, missing data, legal requirements, important dependencies)" onSkip={() => setAnswers(prev => ({ ...prev, risks: '' }))} />
          <textarea aria-label="Which risks can currently be identified? (Uncertainties, missing data, legal requirements, important dependencies)" value={answers.risks} onChange={event => setAnswers(prev => ({ ...prev, risks: event.target.value }))} placeholder="Type for answer" style={TEXTAREA_STYLE} />
        </div>
      </div>

      <div className="px-5 pb-5">
        <button
          type="button"
          onClick={submit}
          className="w-full rounded-xl py-3 text-sm font-semibold"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
        >
          Submit
        </button>
      </div>
    </div>
  )
}
