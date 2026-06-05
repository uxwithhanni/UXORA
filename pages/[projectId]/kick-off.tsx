import React, { useState, useRef, useEffect } from 'react'
import AppShell from '../../components/AppShell'
import PhaseSummaryView from '../../components/PhaseSummaryView'
import { usePhase } from '../../lib/usePhase'
import { useRouter } from 'next/router'

// ── Checklist data (1:1 from design) ─────────────────────────────────────────
interface CheckItem { id: string; text: string }
interface CheckSection { id: string; icon: string; title: string; items: CheckItem[] }

const CHECKLIST: CheckSection[] = [
  {
    id: 'project-goals',
    icon: '🎯',
    title: 'Project goals',
    items: [
      { id: 'pg1', text: 'Why is there a need for this project?' },
      { id: 'pg2', text: 'What type of product is it? (App, website, SaaS, etc.)' },
      { id: 'pg3', text: 'Describe the main goal of the project in 2–3 sentences. (Increase revenue, optimise processes, etc.)' },
      { id: 'pg4', text: 'Are there specific KPIs or success criteria that need to be met?' },
      { id: 'pg5', text: 'Can you describe the thematic focus of the product in more detail?' },
      { id: 'pg6', text: 'Which tasks and topics should be addressed in the project? (Research, design creation, technical implementation)' },
    ],
  },
  {
    id: 'target-audience',
    icon: '👥',
    title: 'Target audience',
    items: [
      { id: 'ta1', text: 'Are future users known? If so, is there already direct contact with the user groups?' },
      { id: 'ta2', text: 'Who is supposed to use your product? (B2B, B2C, specific age groups, industries)' },
      { id: 'ta3', text: 'What needs or pain points do these users have?' },
      { id: 'ta4', text: 'What tasks do users aim to accomplish with the future product?' },
      { id: 'ta5', text: 'Is there already feedback or experience with similar products or predecessor products?' },
    ],
  },
  {
    id: 'product-description',
    icon: '📦',
    title: 'Product description',
    items: [
      { id: 'pd1', text: 'Is it a redesign or a completely new development?' },
      { id: 'pd2', text: 'Which core functions or features are planned?' },
      { id: 'pd3', text: 'On which devices should the product be available?' },
      { id: 'pd4', text: 'Are there any special aspects of the interaction? (Mouse, controller, joystick, individual keys, touch, etc.)' },
    ],
  },
  {
    id: 'project-team',
    icon: '🤝',
    title: 'Project team',
    items: [
      { id: 'pt1', text: 'Who is part of the project team?' },
      { id: 'pt2', text: 'Which resources are available in the project team?' },
      { id: 'pt3', text: 'Which stakeholders or partners are needed for decisions?' },
      { id: 'pt4', text: 'Which stakeholders or partners should be actively integrated into the development process?' },
      { id: 'pt5', text: 'Who is the specific contact person on the customer side for the project?' },
    ],
  },
  {
    id: 'overall-conditions',
    icon: '⚙️',
    title: 'Overall conditions',
    items: [
      { id: 'oc1', text: 'What limitations exist? (budget, time, team size, technical resources)' },
      { id: 'oc2', text: 'Are there external factors that need to be considered? (legal requirements, market conditions, internal processes)' },
      { id: 'oc3', text: 'What information classification must be taken into account? (secret, confidential, internal, public)' },
      { id: 'oc4', text: 'Which tools or technologies are available or allowed to be used?' },
      { id: 'oc5', text: 'Are there specific requirements for design or a style guide that should be used?' },
      { id: 'oc6', text: 'Are there valuable insights that should be incorporated into product development?' },
    ],
  },
  {
    id: 'procedure',
    icon: '📋',
    title: 'Procedure & Organisation',
    items: [
      { id: 'pr1', text: 'Are there specific milestones or deadlines that need to be met?' },
      { id: 'pr2', text: 'How much time should be planned for the development process (idea generation and elaboration)?' },
      { id: 'pr3', text: 'In what form and where should work results be recorded?' },
      { id: 'pr4', text: 'What form of collaboration is desired?' },
      { id: 'pr5', text: 'At what time intervals should an exchange take place?' },
    ],
  },
]

// ── PDF generation (new window approach — avoids CSS cascade issues) ──────────
function generateChecklistHTML(checked: Set<string>): string {
  const sectionsHTML = CHECKLIST.map(section => {
    const itemsHTML = section.items.map(item => {
      const isChecked = checked.has(item.id)
      return `
        <div style="display:flex;gap:10px;margin:7px 0;font-size:13px;align-items:flex-start;">
          <div style="
            width:15px;height:15px;border:1.5px solid ${isChecked ? '#22c55e' : '#555'};
            flex-shrink:0;margin-top:1px;display:flex;align-items:center;justify-content:center;
            font-size:11px;color:#22c55e;background:${isChecked ? 'rgba(34,197,94,0.1)' : 'transparent'};
            border-radius:3px;
          ">${isChecked ? '✓' : ''}</div>
          <span style="
            color:${isChecked ? '#888' : '#222'};
            text-decoration:${isChecked ? 'line-through' : 'none'};
            line-height:1.5;
          ">${item.text}</span>
        </div>`
    }).join('')

    return `
      <div style="margin-bottom:22px;">
        <h2 style="font-size:14px;font-weight:700;margin:0 0 8px;padding-bottom:6px;border-bottom:1.5px solid #e5e7eb;color:#111;">
          ${section.title}
        </h2>
        ${itemsHTML}
      </div>`
  }).join('')

  const total = CHECKLIST.reduce((s, sec) => s + sec.items.length, 0)
  const done = checked.size

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>UXORA — Project Kick Off Checklist</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; padding: 40px 48px; color: #111; background: #fff; }
    @media print {
      body { padding: 24px 32px; }
    }
  </style>
</head>
<body>
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
    <h1 style="font-size:20px;font-weight:800;color:#111;">Project Kick Off Checklist</h1>
    <span style="font-size:12px;color:#666;">UXORA</span>
  </div>
  <p style="font-size:12px;color:#666;margin-bottom:28px;">${done} of ${total} items checked</p>
  ${sectionsHTML}
  <p style="margin-top:32px;font-size:10px;color:#aaa;text-align:center;">Generated by UXORA — ${new Date().toLocaleDateString()}</p>
</body>
</html>`
}

// ── Intro view ────────────────────────────────────────────────────────────────
function IntroView({ onCreateChecklist, onComplete }: {
  onCreateChecklist: () => void
  onComplete: () => void
}) {
  return (
    <div className="max-w-2xl mx-auto w-full py-10 px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-1" style={{ color: '#e8eaf0' }}>Let's start!</h1>
        <p className="text-sm" style={{ color: '#8b91a8' }}>Project Kick Off</p>
      </div>

      <div
        className="rounded-2xl p-7 mb-5 text-sm leading-relaxed"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', color: '#a0a6bc' }}
      >
        <p className="mb-4">
          A project kick-off is an important starting point for your project. It helps you to create a
          common understanding and clarify important questions in advance, so as not to jeopardize the
          processing of the project. This saves you time, resources — and therefore also nerves — during
          the course of the process.
        </p>
        <p>
          In addition, you get to know the team and can clarify responsibilities and contacts. Especially
          as the project progresses, some questions will certainly arise that you can address directly.
        </p>
      </div>

      {/* Tip */}
      <div
        className="rounded-2xl px-5 py-4 mb-8 flex items-start gap-3 text-sm"
        style={{ background: 'rgba(108,99,255,0.08)', border: '1px solid rgba(108,99,255,0.25)' }}
      >
        <span className="text-lg flex-shrink-0">💡</span>
        <div>
          <span className="font-semibold" style={{ color: '#e8eaf0' }}>Tip — </span>
          <span style={{ color: '#a0a6bc' }}>
            Meet with all those responsible for a conversation — either remotely or on-site — to get to
            know each other better.
          </span>
        </div>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onCreateChecklist}
          className="px-6 py-3 rounded-xl text-sm font-semibold transition-colors"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
        >
          Create checklist
        </button>
        <button
          onClick={onComplete}
          className="px-6 py-3 rounded-xl text-sm font-medium transition-colors"
          style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
        >
          Complete phase
        </button>
      </div>
    </div>
  )
}

// ── Checklist view ────────────────────────────────────────────────────────────
function ChecklistView({ onDownload, onComplete }: {
  onDownload: () => void
  onComplete: () => void
}) {
  const total = CHECKLIST.reduce((s, sec) => s + sec.items.length, 0)

  return (
    <div className="max-w-2xl mx-auto w-full py-10 px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ color: '#e8eaf0' }}>Checkliste</h1>
        <p className="text-sm" style={{ color: '#8b91a8' }}>{total} questions to cover in your kick-off</p>
      </div>

      {/* Divider */}
      <div className="h-px mb-8" style={{ background: 'var(--color-border)' }} />

      {/* Sections */}
      <div className="flex flex-col gap-5 mb-8">
        {CHECKLIST.map(section => (
          <div
            key={section.id}
            className="rounded-2xl overflow-hidden"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
          >
            {/* Section header */}
            <div
              className="flex items-center justify-between px-5 py-4 border-b"
              style={{ borderColor: 'var(--color-border)' }}
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{section.icon}</span>
                <span className="text-sm font-bold" style={{ color: '#e8eaf0' }}>{section.title}</span>
              </div>
              <span className="text-xs font-medium" style={{ color: '#8b91a8' }}>
                {section.items.length} questions
              </span>
            </div>

              {/* Items */}
              <div className="px-5 py-3 flex flex-col gap-1">
                {section.items.map(item => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 py-2.5 rounded-lg px-2 select-none"
                  >
                    {/* Checkbox — read-only, always unchecked */}
                    <span
                      className="flex-shrink-0 w-5 h-5 rounded flex items-center justify-center mt-0.5"
                      style={{ border: '2px solid #3d4257', background: 'transparent' }}
                    />
                    <span className="text-sm leading-relaxed" style={{ color: '#c0c4d6' }}>
                      {item.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        )}
      </div>

      {/* Customise note */}
      <div
        className="rounded-2xl px-5 py-4 mb-8 text-sm leading-relaxed"
        style={{ background: 'rgba(108,99,255,0.08)', border: '1px solid rgba(108,99,255,0.2)', color: '#a0a6bc' }}
      >
        <span className="font-semibold" style={{ color: '#e8eaf0' }}>Missing topic areas or specific questions? </span>
        No problem! I am happy to help you adapt the checklist to your needs. To do this, give specific
        instructions and wishes in the input field below.
      </div>

      {/* Action bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={onDownload}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
          style={{ color: '#8b91a8', background: 'var(--color-surface)', border: '1.5px solid var(--color-border)' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#c0c4d6')}
          onMouseLeave={e => (e.currentTarget.style.color = '#8b91a8')}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Download as PDF
        </button>
        <button
          onClick={onComplete}
          className="px-6 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
        >
          Complete phase
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}

// ── Summary view ──────────────────────────────────────────────────────────────
function SummaryView({ hadChecklist, onDownload, onProjectPlan, onGenericPlan }: {
  hadChecklist: boolean
  onDownload: () => void
  onProjectPlan: () => void
  onGenericPlan: () => void
}) {
  const total = CHECKLIST.reduce((s, sec) => s + sec.items.length, 0)

  return (
    <div className="max-w-2xl mx-auto w-full py-10 px-8">
      {/* Success banner */}
      <div
        className="rounded-2xl p-7 mb-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-5"
          style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.3)' }}
        >
          ✅
        </div>
        <h2 className="text-xl font-bold mb-3" style={{ color: '#e8eaf0' }}>
          Complete phase
        </h2>
        <p className="text-sm leading-relaxed" style={{ color: '#a0a6bc' }}>
          You have successfully conducted the kick-off. Now you have all the information to start the
          development process. Get an individual project plan created for yourself or choose a generic
          development process.
        </p>
      </div>

      {/* CTA buttons */}
      <div className="flex gap-3 mb-8">
        <button
          onClick={onProjectPlan}
          className="flex-1 px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
          style={{ background: 'var(--color-accent)', color: '#fff' }}
          onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-accent-hover)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'var(--color-accent)')}
        >
          Create project plan
        </button>
        <button
          onClick={onGenericPlan}
          className="flex-1 px-5 py-3 rounded-xl text-sm font-medium transition-colors"
          style={{ background: 'var(--color-surface)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
        >
          Use generic project plan
        </button>
      </div>

      {/* Created checklist — only shown if checklist was generated */}
      {hadChecklist && (
        <div
          className="rounded-2xl p-6"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        >
          <h3 className="text-sm font-bold mb-1" style={{ color: '#e8eaf0' }}>
            📎 Created Checklist
          </h3>
          <p className="text-xs mb-4" style={{ color: '#8b91a8' }}>
            Here you will find the checklist that I created for you:
          </p>
          <button
            onClick={onDownload}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors w-full"
            style={{ background: 'var(--color-surface-2)', border: '1.5px solid var(--color-border)', color: '#c0c4d6' }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
            onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--color-border)')}
          >
            <span className="text-xl">📄</span>
            <div className="text-left">
              <p className="font-medium" style={{ color: '#e8eaf0' }}>Checkliste.pdf</p>
              <p className="text-xs" style={{ color: '#8b91a8' }}>{total} questions</p>
            </div>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="ml-auto flex-shrink-0">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function KickOffPage() {
  const { project, loading, completePhase } = usePhase('kick-off')
  const router = useRouter()
  const projectId = router.query.projectId as string

  const [view, setView] = useState<'intro' | 'checklist' | 'summary'>('intro')

  // Restore summary view if phase already done on load
  useEffect(() => {
    if (!loading && project) {
      const phase = project.phases.find(p => p.id === 'kick-off')
      if (phase?.status === 'done') setView('summary')
    }
  }, [loading, project])

  const checklistTotal = CHECKLIST.reduce((s, sec) => s + sec.items.length, 0)

  function handleDownload() {
    const html = generateChecklistHTML(new Set<string>())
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

  function handleCreateChecklist() {
    setView('checklist')
  }

  function handleCompleteFromIntro() {
    setView('summary')
    completePhase().catch(console.error)
  }

  function handleCompleteFromChecklist() {
    setView('summary')
    completePhase().catch(console.error)
  }

  async function handleProjectPlan() {
    await completePhase('project-plan')
  }

  async function handleGenericPlan() {
    await completePhase('project-plan')
  }

  // Derive CTA actions based on whether the project plan is already generated
  const projectPlanDone = project?.phases.find(p => p.id === 'project-plan')?.status === 'done'
  const summaryActions = projectPlanDone
    ? [{ label: '🔍 Jump to Understand Phase', primary: true as const, onClick: () => router.push(`/${projectId}/understand`) }]
    : [
        { label: 'Create project plan', primary: true as const, onClick: handleProjectPlan },
        { label: 'Use generic project plan', onClick: handleGenericPlan },
      ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
        <span className="text-sm" style={{ color: '#8b91a8' }}>Loading…</span>
      </div>
    )
  }

  return (
    <AppShell crumbs={[...(project?.name ? [{ label: project.name }] : []), { label: 'Project Kick Off' }]}>
      <div className="flex-1 overflow-y-auto" style={{ overflowAnchor: 'none' } as React.CSSProperties}>
        {view === 'intro' && (
          <IntroView
            onCreateChecklist={handleCreateChecklist}
            onComplete={handleCompleteFromIntro}
          />
        )}
        {view === 'checklist' && (
          <ChecklistView
            onDownload={handleDownload}
            onComplete={handleCompleteFromChecklist}
          />
        )}
        {view === 'summary' && (
          <PhaseSummaryView
            phaseEmoji="🚀"
            phaseLabel="Project Kick Off"
            description="You have successfully conducted the kick-off. Now you have all the information to start the development process. Get an individual project plan created for yourself or choose a generic development process."
            actions={summaryActions}
            artifactsTitle="Find here created checklists"
            artifacts={[
              { label: `${checklistTotal} questions`, filename: 'Checkliste.pdf', onDownload: handleDownload },
            ]}
          />
        )}
      </div>
    </AppShell>
  )
}
