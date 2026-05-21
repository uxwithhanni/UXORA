import React from 'react'
import type { ConfidenceLevel } from '../types/project'

interface Props {
  level?: ConfidenceLevel
  isSuggestion?: boolean
  usedDocuments?: boolean
}

type BadgeConfig = { label: string; color: string; tooltip: string }

function getBadge({ level, isSuggestion, usedDocuments }: Props): BadgeConfig {
  if (isSuggestion) return { label: 'Suggestion', color: 'bg-purple-600', tooltip: 'This is a suggested project plan' }
  if (usedDocuments) return { label: 'Use of shared documents', color: 'bg-blue-600', tooltip: 'Generated using your uploaded documents' }
  if (level === 'low') return { label: 'Uncertainties detected', color: 'bg-red-600', tooltip: 'Strong uncertainty whether the answer is correct. Provide more input' }
  if (level === 'medium') return { label: 'Possible uncertainties', color: 'bg-yellow-600', tooltip: 'Answer may possibly be incorrect. Provide more input to improve the answer' }
  return { label: 'Confident', color: 'bg-green-600', tooltip: 'Answer very likely correct' }
}

export default function ConfidenceBadge(props: Props) {
  const badge = getBadge(props)
  return (
    <span
      className={`relative inline-flex items-center px-2 py-0.5 rounded text-xs text-white font-medium ml-2 cursor-default group ${badge.color}`}
      title={badge.tooltip}
    >
      {badge.label}
      <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-50 hidden group-hover:block w-56 bg-gray-900 text-white text-xs rounded p-2 shadow-lg pointer-events-none">
        {badge.tooltip}
      </span>
    </span>
  )
}
