import React, { useRef } from 'react'
import type { ChatEntry, DesignQuestionnaireAnswers } from '../types/project'
import ConfidenceBadge from './ConfidenceBadge'
import AdaptedBanner from './AdaptedBanner'
import ActionButtons from './ActionButtons'
import PhaseContent from './PhaseContent'
import QuestionnaireCard from './QuestionnaireCard'
import ConceptSheetQuestionnaire from './ConceptSheetQuestionnaire'
import UsabilityQuestionnaire from './UsabilityQuestionnaire'
import DesignQuestionnaire from './DesignQuestionnaire'
import OutcomeActions from './OutcomeActions'
import CompetitorLinks from './CompetitorLinks'
import CheckboxCard from './CheckboxCard'

interface Props {
  entry: ChatEntry
  onAction: (action: string) => void
  onDownloadReport?: (entry: ChatEntry) => void
}

function downloadHtml(htmlContent: string, filename: string) {
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:800px;height:1px;border:none;'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument ?? iframe.contentWindow?.document
  if (!doc) { document.body.removeChild(iframe); return }
  doc.open(); doc.write(htmlContent); doc.close()
  setTimeout(() => {
    iframe.contentWindow?.print()
    setTimeout(() => { try { document.body.removeChild(iframe) } catch {} }, 2000)
  }, 400)
}

export default function ChatMessage({ entry, onAction, onDownloadReport }: Props) {
  const isAssistant = entry.role === 'assistant'
  const ref = useRef<HTMLDivElement>(null)
  const specCardRef = useRef<HTMLDivElement>(null)

  async function downloadSpecAsPng() {
    const el = specCardRef.current
    if (!el) return
    try {
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(el, { cacheBust: true, backgroundColor: '#0e0f1a' })
      const link = document.createElement('a')
      link.download = (entry.researchLabel ?? 'design-spec').replace(/\.pdf$/i, '.png')
      link.href = dataUrl
      link.click()
    } catch (err) {
      console.error('PNG export failed', err)
    }
  }

  return (
    <div ref={ref} data-role={entry.role} className={`mb-6 ${isAssistant ? '' : 'flex justify-end'}`}>
      {isAssistant ? (
        <div className="w-full">
          {entry.isAdapted && <AdaptedBanner />}

          {entry.showConceptQuestionnaire ? (
            <ConceptSheetQuestionnaire
              onSubmit={(answers) => onAction(`__conceptSubmit__:${JSON.stringify(answers)}`)}
              onSkip={() => onAction('Define features')}
            />
          ) : entry.showUsabilityQuestionnaire ? (
            <UsabilityQuestionnaire
              onSubmit={(blocks) => onAction(`__usabilitySubmit__:${JSON.stringify(blocks)}`)}
              onSkip={() => onAction('Moderate Testing')}
            />
          ) : entry.showDesignQuestionnaire ? (
            <DesignQuestionnaire
              onSubmit={(answers: DesignQuestionnaireAnswers) =>
                onAction(`__designSubmit__:${JSON.stringify(answers)}`)
              }
              onSkip={() => onAction('Get design proposals')}
            />
          ) : entry.showQuestionnaire ? (
            <QuestionnaireCard onAction={onAction} />
          ) : (
            entry.loadingSpinner ? (
              <div className="flex items-center gap-2 py-2">
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map(i => (
                    <span
                      key={i}
                      className="block w-2 h-2 rounded-full bg-indigo-400 opacity-70"
                      style={{
                        animation: 'bounce 1.2s ease-in-out infinite',
                        animationDelay: `${i * 0.2}s`,
                      }}
                    />
                  ))}
                </div>
                <span className="text-xs" style={{ color: '#5a5f78' }}>AI is thinking…</span>
                <style>{`
                  @keyframes bounce {
                    0%, 80%, 100% { transform: translateY(0); }
                    40% { transform: translateY(-6px); }
                  }
                `}</style>
              </div>
            ) : (
              <>
                {entry.heading && (
                  <div className="flex items-center mb-2">
                    <h2 className="text-lg font-bold" style={{ color: '#e8eaf0' }}>
                      {entry.heading}
                    </h2>
                    {entry.confidence && <ConfidenceBadge level={entry.confidence} />}
                    {entry.isSuggestion && <ConfidenceBadge isSuggestion />}
                    {entry.usedDocuments && <ConfidenceBadge usedDocuments />}
                  </div>
                )}
                {entry.content && <PhaseContent content={entry.content} />}

                {/* Inline notice (e.g. AI unavailable) */}
                {entry.notice && (
                  <div
                    className="flex gap-3 rounded-xl px-4 py-3 my-4 text-sm"
                    style={{
                      background: entry.notice.type === 'warning' ? 'rgba(234,179,8,0.10)' : 'rgba(99,102,241,0.10)',
                      border: `1.5px solid ${entry.notice.type === 'warning' ? 'rgba(234,179,8,0.35)' : 'rgba(99,102,241,0.35)'}`,
                      color: entry.notice.type === 'warning' ? '#fde68a' : '#c7d2fe',
                    }}
                  >
                    <span style={{ flexShrink: 0 }}>{entry.notice.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
                    <PhaseContent content={entry.notice.message} />
                  </div>
                )}

                {/* Competitor links */}
                {entry.competitorLinks && entry.competitorLinks.length > 0 && (
                  <CompetitorLinks
                    intro={entry.competitorLinksIntro ?? 'Based on your information, I have been able to find the following competitors:'}
                    competitors={entry.competitorLinks}
                    disclaimer={entry.competitorLinksDisclaimer}
                  />
                )}

                {/* Generated design images (from DALL-E, shown below proposal text) */}
                {entry.designImages && entry.designImages.length > 0 && (
                  <div className="mt-4 mb-2">
                    <p className="text-xs font-semibold mb-3" style={{ color: '#a0a6bc', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      🖼️ Generated design visuals
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(entry.designImages.length, 2)}, 1fr)`, gap: 12 }}>
                      {entry.designImages.map((img, i) => (
                        <div
                          key={i}
                          className="rounded-xl overflow-hidden"
                          style={{ border: '1px solid var(--color-border)', background: 'var(--color-surface-2)' }}
                        >
                          <img
                            src={img.url}
                            alt={img.label}
                            style={{ width: '100%', height: 'auto', display: 'block' }}
                            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
                          />
                          <div className="px-3 py-2 flex items-center justify-between gap-2">
                            <p className="text-xs font-medium truncate" style={{ color: '#c0c4d6' }}>{img.label}</p>
                            <a
                              href={img.url}
                              download={`${img.label.replace(/\s+/g, '-')}.png`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Download image"
                              style={{
                                flexShrink: 0,
                                padding: '4px 8px',
                                borderRadius: 8,
                                background: 'rgba(108,99,255,0.12)',
                                border: '1px solid rgba(108,99,255,0.3)',
                                color: 'var(--color-accent)',
                                fontSize: 11,
                                fontWeight: 600,
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              PNG
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Research / Competitive Analysis PDF download */}
                {entry.researchContent && !entry.reportType && (
                  <button
                    onClick={() => downloadHtml(entry.researchContent!, entry.researchLabel ?? 'Research_Report.pdf')}
                    className="flex items-center gap-2 mt-3 mb-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
                    style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {entry.researchLabel ?? 'Download Research Report'}
                  </button>
                )}

                {/* Multiple downloadable artifacts (e.g. phase completion summaries) */}
                {entry.summarySectionArtifacts && entry.summarySectionArtifacts.length > 0 && (
                  <div className="mt-3 mb-1 flex flex-col gap-2">
                    {entry.summarySectionArtifacts.map((artifact, i) => (
                      <button
                        key={i}
                        onClick={() => downloadHtml(artifact.researchContent, artifact.researchLabel)}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
                        style={{ background: 'rgba(108,99,255,0.10)', border: '1.5px solid rgba(108,99,255,0.25)', color: '#a5b4fc' }}
                        onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.5)')}
                        onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.25)')}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        {artifact.heading} — Download
                      </button>
                    ))}
                  </div>
                )}

                {/* PNG download for design spec outputs */}
                {entry.isDesignSpec && (
                  <div ref={specCardRef} style={{ marginTop: 4 }}>
                    <button
                      onClick={downloadSpecAsPng}
                      className="flex items-center gap-2 mt-1 mb-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
                      style={{
                        background: 'rgba(108,99,255,0.12)',
                        border: '1.5px solid rgba(108,99,255,0.35)',
                        color: 'var(--color-accent)',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.7)')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(108,99,255,0.35)')}
                    >
                      🖼️ Download as PNG
                    </button>
                  </div>
                )}

                {entry.checkboxList && entry.checkboxList.length > 0 && (
                  <CheckboxCard
                    items={entry.checkboxList}
                    action={entry.checkboxAction ?? 'Continue'}
                    onAction={(selected) => {
                      const selectedIds = selected.map(item => item.id).join(',')
                      onAction(`__checkbox:${entry.checkboxAction ?? 'Continue'}:${selectedIds}`)
                    }}
                  />
                )}

                {entry.isOutcome && (
                  <OutcomeActions content={entry.content} onRepeat={() => onAction('__repeat__')} />
                )}
                {entry.actions && (entry.actions.length > 0 || (entry.learnMoreActions && entry.learnMoreActions.length > 0) || (entry.deeperActions && entry.deeperActions.length > 0)) && (
                  <ActionButtons actions={entry.actions ?? []} learnMoreActions={entry.learnMoreActions} deeperActions={entry.deeperActions} onAction={onAction} />
                )}

                {entry.reportType && entry.researchContent && (
                  <div className="mt-4 pt-3 border-t border-indigo-500/20">
                    <button
                      onClick={() => onDownloadReport?.(entry)}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                      style={{
                        background: 'rgba(108, 99, 255, 0.15)',
                        border: '1px solid rgba(108, 99, 255, 0.35)',
                        color: '#a5b4fc',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      Download as PDF
                    </button>
                  </div>
                )}
              </>
            )
          )}
        </div>
      ) : (
        <div
          className="max-w-xl rounded-2xl px-4 py-3 text-sm"
          style={{
            background: 'rgba(108,99,255,0.12)',
            border: '1px solid rgba(108,99,255,0.3)',
            color: '#d4d1ff',
          }}
        >
          {entry.content}
        </div>
      )}
    </div>
  )
}

