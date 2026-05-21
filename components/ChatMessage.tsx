import React from 'react'
import type { ChatEntry } from '../types/project'
import ConfidenceBadge from './ConfidenceBadge'
import AdaptedBanner from './AdaptedBanner'
import ActionButtons from './ActionButtons'

interface Props {
  entry: ChatEntry
  onAction: (action: string) => void
}

export default function ChatMessage({ entry, onAction }: Props) {
  const isAssistant = entry.role === 'assistant'

  return (
    <div className={`mb-6 ${isAssistant ? '' : 'flex justify-end'}`}>
      {isAssistant ? (
        <div className="w-full">
          {entry.isAdapted && <AdaptedBanner />}
          {entry.heading && (
            <div className="flex items-center mb-2">
              <h2 className="text-lg font-semibold text-text">{entry.heading}</h2>
              {entry.confidence && <ConfidenceBadge level={entry.confidence} />}
              {entry.isSuggestion && <ConfidenceBadge isSuggestion />}
              {entry.usedDocuments && <ConfidenceBadge usedDocuments />}
            </div>
          )}
          <div className="text-text/90 leading-relaxed whitespace-pre-wrap">{entry.content}</div>
          {entry.actions && entry.actions.length > 0 && (
            <ActionButtons actions={entry.actions} onAction={onAction} />
          )}
        </div>
      ) : (
        <div className="max-w-xl bg-surface-2 border border-border rounded-lg px-4 py-3 text-sm text-text">
          {entry.content}
        </div>
      )}
    </div>
  )
}
