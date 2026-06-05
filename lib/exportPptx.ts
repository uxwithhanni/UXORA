// lib/exportPptx.ts
// Client-side PPTX landscape template generation using pptxgenjs
// All slides use LAYOUT_WIDE (13.33 x 7.5 inches landscape)

// eslint-disable-next-line @typescript-eslint/no-require-imports
const PptxGenJS = require('pptxgenjs')

const DARK_BG = '0e0f1a'
const ACCENT = '6c63ff'
const TEXT_PRIMARY = 'e8eaf0'
const TEXT_MUTED = 'a0a6bc'
const BORDER = '2a2d3e'
const CARD_BG = '14162a'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function makePptx(): any {
  const pptx = new PptxGenJS()
  pptx.defineLayout({ name: 'WIDE', width: 13.33, height: 7.5 })
  pptx.layout = 'WIDE'
  return pptx
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function addHeaderBar(slide: any, title: string, subtitle: string) {
  slide.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: ACCENT }, line: { color: ACCENT } })
  slide.addText(title, {
    x: 0.3, y: 0.1, w: 10, h: 0.5,
    fontSize: 20, bold: true, color: 'FFFFFF', fontFace: 'Calibri',
  })
  slide.addText(subtitle, {
    x: 0.3, y: 0.58, w: 12, h: 0.32,
    fontSize: 10, color: 'DDDDFF', fontFace: 'Calibri', italic: true,
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function addBox(slide: any, label: string, hint: string, x: number, y: number, w: number, h: number) {
  slide.addShape('rect', { x, y, w, h, fill: { color: CARD_BG }, line: { color: BORDER, pt: 1 } })
  if (label) {
    slide.addText(label, {
      x: x + 0.1, y: y + 0.07, w: w - 0.2, h: 0.25,
      fontSize: 8, bold: true, color: ACCENT, fontFace: 'Calibri',
    })
  }
  slide.addText(hint, {
    x: x + 0.1, y: y + (label ? 0.32 : 0.1), w: w - 0.2, h: h - (label ? 0.42 : 0.2),
    fontSize: 8, color: TEXT_MUTED, fontFace: 'Calibri', italic: true, valign: 'top',
  })
}

// ── Persona ───────────────────────────────────────────────────────────────────

export function generatePersonaPptx(selectedFieldIds: string[]): void {
  const fields = new Set(selectedFieldIds)
  const pptx = makePptx()

  for (let i = 1; i <= 2; i++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const slide: any = pptx.addSlide()
    slide.background = { color: DARK_BG }
    addHeaderBar(slide, `Persona ${i}`, 'Replace with a memorable persona name that reflects their role')

    // Left column
    let leftY = 1.1
    const leftW = 2.8

    if (fields.has('image')) {
      slide.addShape('rect', { x: 0.3, y: leftY, w: leftW, h: 2.5, fill: { color: CARD_BG }, line: { color: BORDER, pt: 1 } })
      slide.addText('👤\n\nAdd Photo Here', {
        x: 0.3, y: leftY, w: leftW, h: 2.5,
        fontSize: 12, color: TEXT_MUTED, align: 'center', valign: 'middle', fontFace: 'Calibri', italic: true,
      })
      leftY += 2.6
    }

    if (fields.has('basic-data')) {
      addBox(slide, 'Basic Data', 'Name, Age, Job title, Location', 0.3, leftY, leftW, 1.1)
      leftY += 1.15
    }

    if (fields.has('demographic-data')) {
      addBox(slide, 'Demographic Data', 'Education, Family status, Income level', 0.3, leftY, leftW, 1.0)
    }

    // Right area: 2 columns
    const col1X = 3.4
    const col2X = 8.2
    const col1W = 4.5
    const col2W = 4.8
    let rightY = 1.1
    const boxH = 1.55

    if (fields.has('goals-needs')) {
      addBox(slide, '🎯 Goals & Needs', '• Primary goal\n• Secondary goal\n• Key need', col1X, rightY, col1W, boxH)
    }
    if (fields.has('pain-points')) {
      addBox(slide, '😤 Pain Points & Challenges', '• Pain point 1\n• Pain point 2\n• Key challenge', col2X, rightY, col2W, boxH)
    }
    rightY += boxH + 0.15

    if (fields.has('user-context')) {
      addBox(slide, '💻 User Context', 'Devices used, usage scenarios, technical requirements', col1X, rightY, col1W, boxH)
    }
    if (fields.has('motivation')) {
      addBox(slide, '💡 Motivation & Point of View', 'What motivates them? How do they see the world?', col2X, rightY, col2W, boxH)
    }
    rightY += boxH + 0.15

    if (fields.has('behavior')) {
      addBox(slide, '🔄 Behavior & Usage Patterns', 'Frequency of use, typical tasks, daily routines', col1X, rightY, col1W, boxH)
    }
    if (fields.has('quote')) {
      addBox(slide, '💬 Quote or Motto', '"Type a memorable quote that captures this persona\'s mindset"', col2X, rightY, col2W, boxH)
    }
  }

  pptx.writeFile({ fileName: 'Persona_Template.pptx' })
}

// ── User Journey ──────────────────────────────────────────────────────────────

export function generateUserJourneyPptx(selectedFieldIds: string[]): void {
  const fields = new Set(selectedFieldIds)
  const pptx = makePptx()

  for (let i = 1; i <= 2; i++) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const slide: any = pptx.addSlide()
    slide.background = { color: DARK_BG }
    addHeaderBar(slide, `User Journey ${i}`, 'Persona: [Name] · Scenario: [Describe the scenario]')

    const phases = ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Phase 5']
    const startX = 0.3
    const totalW = 13.33 - startX * 2
    const colW = totalW / phases.length
    let rowY = 1.1

    // Phase header row
    phases.forEach((ph, idx) => {
      slide.addShape('rect', {
        x: startX + idx * colW, y: rowY, w: colW - 0.05, h: 0.42,
        fill: { color: '1c1e32' }, line: { color: ACCENT, pt: 1 },
      })
      slide.addText(ph, {
        x: startX + idx * colW + 0.05, y: rowY + 0.06, w: colW - 0.1, h: 0.32,
        fontSize: 10, bold: true, color: TEXT_PRIMARY, align: 'center', fontFace: 'Calibri',
      })
    })
    rowY += 0.47

    const rows = [
      { key: 'touchpoints', label: 'Touchpoints', hint: 'e.g. Website, App, Email' },
      { key: 'channels', label: 'Channels & Platforms', hint: 'e.g. Mobile, Desktop, In-person' },
      { key: 'emotions', label: 'Emotions & Thoughts', hint: 'e.g. Confused → Excited → Satisfied' },
      { key: 'duration', label: 'Duration', hint: 'e.g. 5 min, 1 hour, 1 day' },
    ]

    const filteredRows = rows.filter(r => fields.has(r.key) || r.key === 'touchpoints')
    const remainingH = 7.5 - rowY - 0.1
    const boxH = Math.max(0.7, remainingH / filteredRows.length - 0.05)

    filteredRows.forEach(row => {
      // Row label on left edge
      slide.addText(row.label, {
        x: 0, y: rowY + boxH * 0.5 - 0.15, w: startX, h: 0.3,
        fontSize: 7, bold: true, color: ACCENT, fontFace: 'Calibri', align: 'right',
      })
      phases.forEach((_, idx) => {
        addBox(slide, '', row.hint, startX + idx * colW, rowY, colW - 0.05, boxH)
      })
      rowY += boxH + 0.05
    })
  }

  pptx.writeFile({ fileName: 'UserJourney_Template.pptx' })
}

// ── Customer Journey Map ──────────────────────────────────────────────────────

export function generateCustomerJourneyMapPptx(selectedFieldIds: string[]): void {
  const fields = new Set(selectedFieldIds)
  const pptx = makePptx()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const slide: any = pptx.addSlide()
  slide.background = { color: DARK_BG }
  addHeaderBar(slide, 'Customer Journey Map', 'Product: [Name] · Audience: [Target group]')

  const phases = ['Awareness', 'Consideration', 'Decision', 'Onboarding', 'Loyalty']
  const startX = 0.3
  const totalW = 13.33 - startX * 2
  const colW = totalW / phases.length
  let rowY = 1.1

  // Phase header
  phases.forEach((ph, idx) => {
    slide.addShape('rect', {
      x: startX + idx * colW, y: rowY, w: colW - 0.05, h: 0.42,
      fill: { color: '1c1e32' }, line: { color: ACCENT, pt: 1 },
    })
    slide.addText(ph, {
      x: startX + idx * colW + 0.05, y: rowY + 0.06, w: colW - 0.1, h: 0.32,
      fontSize: 10, bold: true, color: TEXT_PRIMARY, align: 'center', fontFace: 'Calibri',
    })
  })
  rowY += 0.47

  const rows = [
    { key: 'touchpoints', label: 'Touchpoints', hint: 'Where does the customer interact?' },
    { key: 'channels', label: 'Channels & Platforms', hint: 'e.g. Social, Email, App, Store' },
    { key: 'emotions-thoughts', label: 'Emotions & Thoughts', hint: 'How does the customer feel at this stage?' },
    { key: 'pain-points', label: 'Pain Points', hint: 'What frustrates or blocks the customer?' },
    { key: 'stakeholder', label: 'Stakeholder & Persona', hint: 'Who is responsible / which persona?' },
    { key: 'duration', label: 'Duration', hint: 'e.g. 1 day, 1 week, 1 month' },
  ]

  const filteredRows = rows.filter(r => fields.has(r.key) || r.key === 'touchpoints')
  const remainingH = 7.5 - rowY - 0.1
  const boxH = Math.max(0.65, remainingH / filteredRows.length - 0.05)

  filteredRows.forEach(row => {
    slide.addText(row.label, {
      x: 0, y: rowY + boxH * 0.5 - 0.15, w: startX, h: 0.3,
      fontSize: 7, bold: true, color: ACCENT, fontFace: 'Calibri', align: 'right',
    })
    phases.forEach((_, idx) => {
      addBox(slide, '', row.hint, startX + idx * colW, rowY, colW - 0.05, boxH)
    })
    rowY += boxH + 0.05
  })

  pptx.writeFile({ fileName: 'CustomerJourneyMap_Template.pptx' })
}
