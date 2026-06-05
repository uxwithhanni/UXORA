import React from 'react'
import OutcomeActions from './OutcomeActions'

interface QSection { icon: string; title: string; questions: string[] }

const SECTIONS: QSection[] = [
  {
    icon: '🧭',
    title: 'Context & Background',
    questions: [
      'How would you describe your role and your core responsibilities?',
      'What goals do you pursue in your day-to-day work, or in this specific context?',
      'What tools, methods, or processes do you currently use to complete these tasks?',
      'What does a typical day or workflow look like for you?',
      'Which stakeholders or individuals are involved in your work?',
    ],
  },
  {
    icon: '⚡',
    title: 'Current Challenges & Pain Points',
    questions: [
      'Which aspects of your work do you find particularly difficult or frustrating?',
      'Where do you lose the most time or energy?',
      'In which situations do you feel blocked, overwhelmed, or poorly supported?',
      'What workarounds have you created for yourself to deal with problems?',
    ],
  },
  {
    icon: '🔄',
    title: 'Workarounds & Decision-Making Processes',
    questions: [
      'How do you typically approach new tasks or problems?',
      'What criteria are important to you when selecting a tool or solution?',
      'How do you make decisions — is it more data-driven, intuitive, or collaborative?',
      'What information do you need to make good decisions?',
      'How do you communicate with your team or stakeholders?',
    ],
  },
  {
    icon: '✨',
    title: 'Wishes, Needs & Expectations',
    questions: [
      'What would make your daily work routine — or a specific area of your life — significantly easier or more enjoyable?',
      'What features or characteristics would you wish for in your ideal solution?',
      'What would constitute a "wow" moment for you in this context?',
      'What expectations do you have of the tools, services, or products you use?',
      'Is there anything you have long wished for but haven\'t yet found anywhere?',
    ],
  },
  {
    icon: '💡',
    title: 'Motivation & Values',
    questions: [
      'What motivates you most in your life or your work?',
      'Which values are important to you regarding tools or services (e.g., reliability, simplicity, transparency)?',
      'What kind of support makes you feel truly understood?',
      'What does a good user experience mean to you?',
    ],
  },
  {
    icon: '🔭',
    title: 'Experiences with Existing Solutions',
    questions: [
      'Which tools or solutions have you tried so far?',
      'What did you like about them — and what didn\'t you?',
      'Which features do you use most frequently?',
      'Which features are you missing?',
      'What prompted you to switch tools or stop using one?',
    ],
  },
  {
    icon: '🚀',
    title: 'Future & Potential',
    questions: [
      'If you were to imagine an ideal future: How would you like to carry out your tasks?',
      'What changes do you anticipate in your field over the coming years?',
      'What role could new technologies or automation play in this?',
      'What would be a real game changer for you?',
    ],
  },
  {
    icon: '🎬',
    title: 'Closing Questions',
    questions: [
      'Is there anything we haven\'t touched upon yet that is important to you?',
      'If you could improve one thing immediately — what would it be?',
      'How would you know that a solution is truly working for you?',
    ],
  },
]

function generateQuestionnaireHTML(): string {
  const sectionsHTML = SECTIONS.map(sec => {
    const qs = sec.questions.map((q, i) => `
      <div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #f0f0f0;">
        <span style="color:#9ca3af;font-size:12px;min-width:18px;">${i + 1}.</span>
        <span style="font-size:13px;color:#374151;line-height:1.5;">${q}</span>
      </div>`).join('')
    return `
      <div style="margin-bottom:24px;">
        <h2 style="font-size:13px;font-weight:700;margin:0 0 8px;color:#111;display:flex;align-items:center;gap:6px;">
          <span>${sec.icon}</span> ${sec.title}
        </h2>
        ${qs}
      </div>`
  }).join('')

  const total = SECTIONS.reduce((s, sec) => s + sec.questions.length, 0)

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>UXORA — User Interview Questionnaire</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 40px 48px; color: #111; background: #fff; }
    @media print { body { padding: 24px 32px; } }
  </style>
</head>
<body>
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
    <h1 style="font-size:20px;font-weight:800;color:#111;">User Interview Questionnaire</h1>
    <span style="font-size:12px;color:#666;">UXORA</span>
  </div>
  <p style="font-size:12px;color:#888;margin-bottom:28px;">${total} questions across ${SECTIONS.length} sections</p>
  ${sectionsHTML}
  <p style="margin-top:32px;font-size:10px;color:#aaa;text-align:center;">Generated by UXORA — ${new Date().toLocaleDateString()}</p>
</body>
</html>`
}

export function downloadQuestionnaire() {
  const html = generateQuestionnaireHTML()
  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:800px;height:1px;border:none;'
  document.body.appendChild(iframe)
  const doc = iframe.contentDocument ?? iframe.contentWindow?.document
  if (!doc) { document.body.removeChild(iframe); return }
  doc.open()
  doc.write(html)
  doc.close()
  setTimeout(() => {
    iframe.contentWindow?.print()
    setTimeout(() => { try { document.body.removeChild(iframe) } catch {} }, 2000)
  }, 400)
}

function handleDownload() {
  downloadQuestionnaire()
}

const PLAIN_TEXT = SECTIONS.map(sec =>
  `${sec.title}\n` + sec.questions.map((q, i) => `${i + 1}. ${q}`).join('\n')
).join('\n\n')

const CONTINUE_ACTIONS = ['Conduct User Interview', 'Understand Usage Context']
const TERTIARY_ACTION = 'Complete Phase'

function ChipButton({ label, onAction }: { label: string; onAction: (a: string) => void }) {
  return (
    <button
      onClick={() => onAction(label)}
      className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors border"
      style={{ background: 'transparent', borderColor: 'var(--color-border)', color: '#8b91a8' }}
      onMouseEnter={e => {
        ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(108,99,255,0.5)'
        ;(e.currentTarget as HTMLButtonElement).style.color = '#c4c0ff'
        ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(108,99,255,0.07)'
      }}
      onMouseLeave={e => {
        ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'
        ;(e.currentTarget as HTMLButtonElement).style.color = '#8b91a8'
        ;(e.currentTarget as HTMLButtonElement).style.background = 'transparent'
      }}
    >
      {label}
    </button>
  )
}

interface Props {
  onAction: (action: string) => void
}

export default function QuestionnaireCard({ onAction }: Props) {
  return (
    <>
      {/* Card — questionnaire content only */}
      <div
        className="rounded-2xl overflow-hidden mt-1"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <div>
            <h2 className="text-base font-bold" style={{ color: '#e8eaf0' }}>
              🎤 User Interview Questionnaire
            </h2>
            <p className="text-xs mt-0.5" style={{ color: '#5a5f78' }}>
              {SECTIONS.reduce((s, sec) => s + sec.questions.length, 0)} questions · {SECTIONS.length} sections
            </p>
          </div>
          {/* Download icon button */}
          <button
            onClick={handleDownload}
            title="Download as PDF"
            className="w-9 h-9 flex items-center justify-center rounded-xl transition-colors flex-shrink-0"
            style={{ color: '#5a5f78', background: 'var(--color-surface-2)', border: '1px solid var(--color-border)' }}
            onMouseEnter={e => {
              ;(e.currentTarget as HTMLButtonElement).style.color = '#c4c0ff'
              ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(108,99,255,0.4)'
            }}
            onMouseLeave={e => {
              ;(e.currentTarget as HTMLButtonElement).style.color = '#5a5f78'
              ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border)'
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Sections */}
        <div className="px-5 py-4 flex flex-col gap-5">
          {SECTIONS.map(sec => (
            <div key={sec.title}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base">{sec.icon}</span>
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#8b91a8' }}>
                  {sec.title}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                {sec.questions.map((q, i) => (
                  <div key={i} className="flex items-start gap-3 py-1.5">
                    <span className="text-xs flex-shrink-0 mt-0.5 w-5 text-right" style={{ color: '#3d4257' }}>
                      {i + 1}.
                    </span>
                    <span className="text-sm leading-relaxed" style={{ color: '#c0c4d6' }}>{q}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Note — outside card, above action bar */}
      <div
        className="mt-3 px-4 py-3 rounded-xl text-sm"
        style={{ background: 'rgba(108,99,255,0.07)', border: '1px solid rgba(108,99,255,0.18)', color: '#8b91a8' }}
      >
        Do the generated results not meet your requirements? No problem — use the input field to tailor the questionnaire to your needs.
      </div>

      {/* Outcome action bar — directly below */}
      <OutcomeActions content={PLAIN_TEXT} onRepeat={() => onAction('__repeat__')} />

      {/* Continue buttons — with whitespace */}
      <div className="mt-8">
        <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#5a5f78' }}>
          Continue
        </p>
        <div className="flex flex-wrap gap-2 items-center">
          {CONTINUE_ACTIONS.map(a => (
            <ChipButton key={a} label={a} onAction={onAction} />
          ))}
          <button
            onClick={() => onAction(TERTIARY_ACTION)}
            className="ml-auto text-xs font-medium transition-colors px-2 py-1 rounded"
            style={{ color: '#5a5f78' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#a0a6bc')}
            onMouseLeave={e => (e.currentTarget.style.color = '#5a5f78')}
          >
            {TERTIARY_ACTION} →
          </button>
        </div>
      </div>
    </>
  )
}
