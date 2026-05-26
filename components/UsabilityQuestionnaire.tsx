import React, { useState } from 'react'
import type { UsabilityBlocks } from '../types/project'

interface Props {
  onSubmit: (blocks: UsabilityBlocks) => void
  onSkip: () => void
}

const BUILDING_BLOCKS = [
  {
    key: 'preTesting' as const,
    label: 'Pre-Testing Questions',
    description: 'Demographics, experience level, prior product familiarity',
  },
  {
    key: 'taskScenarios' as const,
    label: 'Task Scenarios',
    description: 'Structured task descriptions for think-aloud testing',
  },
  {
    key: 'thinkAloud' as const,
    label: 'Think-Aloud Protocol',
    description: 'Observer instruction guide + space for session notes',
  },
  {
    key: 'postTaskRating' as const,
    label: 'Post-Task Rating (SEQ)',
    description: 'Single Ease Question: 1–7 difficulty scale per task',
  },
  {
    key: 'sus' as const,
    label: 'SUS Scale (10 items)',
    description: 'Standard System Usability Scale questionnaire',
  },
  {
    key: 'nps' as const,
    label: 'NPS Score',
    description: 'Net Promoter Score + follow-up reasoning question',
  },
  {
    key: 'openFeedback' as const,
    label: 'Open Feedback',
    description: 'Free-text: what worked well, what was frustrating',
  },
  {
    key: 'observationNotes' as const,
    label: 'Observation Notes',
    description: 'Structured observer sheet: timestamps + notes',
  },
]

export default function UsabilityQuestionnaire({ onSubmit, onSkip }: Props) {
  const [blocks, setBlocks] = useState<UsabilityBlocks>({
    preTesting: false,
    taskScenarios: false,
    thinkAloud: false,
    postTaskRating: false,
    sus: false,
    nps: false,
    openFeedback: false,
    observationNotes: false,
  })

  const toggle = (key: keyof UsabilityBlocks) =>
    setBlocks(prev => ({ ...prev, [key]: !prev[key] }))

  const anySelected = Object.values(blocks).some(Boolean)

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-3">
          Select Questionnaire Building Blocks
        </h1>
        <p className="text-base text-gray-400">
          Choose the sections to include in your usability test questionnaire. A printable PDF will be generated with your selections.
        </p>
      </div>

      {/* Grid of checkboxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        {BUILDING_BLOCKS.map(block => (
          <label
            key={block.key}
            onClick={() => toggle(block.key)}
            className="p-4 rounded-lg border border-gray-700 bg-gray-800/50 hover:bg-gray-800 cursor-pointer transition-colors group"
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={blocks[block.key]}
                onChange={() => {}}
                className="mt-1 w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-500 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-white group-hover:text-blue-400 transition-colors">
                  {block.label}
                </p>
                <p className="text-sm text-gray-400 mt-1">{block.description}</p>
              </div>
            </div>
          </label>
        ))}
      </div>

      {/* Recommendation note */}
      <div className="p-4 rounded-lg bg-blue-900/30 border border-blue-800/50 mb-8">
        <p className="text-sm text-blue-200">
          💡 Recommended for most tests: Task Scenarios + SUS + Open Feedback
        </p>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 justify-end">
        <button
          onClick={onSkip}
          className="px-6 py-2 text-sm font-semibold rounded-full border border-gray-700 bg-transparent text-gray-400 hover:text-gray-200 hover:border-gray-600 transition-colors"
        >
          Skip for now
        </button>
        <button
          onClick={() => onSubmit(blocks)}
          disabled={!anySelected}
          className={`px-6 py-2 text-sm font-semibold rounded-full transition-colors ${
            anySelected
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          }`}
        >
          Generate Questionnaire
        </button>
      </div>
    </div>
  )
}
