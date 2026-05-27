import type { NextApiRequest, NextApiResponse } from 'next'
import { getAIClient, stripCodeFences } from '../../lib/aiClient'

interface Competitor {
  name: string
  url: string
  description: string
}

export interface CompetitorAnalysisRequest {
  userInput: string
  projectContext?: string
  generateFull?: boolean
  competitors?: Competitor[]
}

interface CompetitorListResponse {
  heading: string
  intro: string
  competitors: Competitor[]
  disclaimer: string
}

interface CompetitorFullResponse {
  heading: string
  content: string
  htmlContent: string
}

export type CompetitorAnalysisResponse = CompetitorListResponse | CompetitorFullResponse

interface FullAnalysisModelResponse {
  heading: string
  content: string
  htmlContent?: string
}

interface ParsedAnalysisSection {
  title: string
  bullets: string[]
  paragraphs: string[]
}

const FIND_COMPETITORS_PROMPT = `You are UXORA, an expert market analyst.
Return raw JSON only with no markdown code fences.
Use this exact schema:
{
  "heading": "🔭 Competitor Analysis",
  "intro": "Based on your information, I have been able to find the following competitors:",
  "competitors": [
    { "name": "Company Name", "url": "https://actual-url.com", "description": "One sentence about what they do and why relevant" }
  ],
  "disclaimer": "Short note about verifying URLs"
}
Find 4-7 real competitors when possible. Prefer official public URLs that are widely associated with each company. Keep descriptions factual and concise.`

const FULL_ANALYSIS_PROMPT = `You are UXORA, an expert product strategist and competitive analyst.
Return raw JSON only with no markdown code fences.
Use this exact schema:
{
  "heading": "🔭 Your Competitor Analysis",
  "content": "Rich content in PhaseContent markdown format with sections like **Strengths**, **Weaknesses**, **Opportunities**, **Your Positioning** — using • for bullets",
  "htmlContent": ""
}
Set htmlContent to an empty string. The server will generate the final printable HTML document.
Make the content specific, strategic, and concise.`



const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

const parsePhaseContent = (content: string) => {
  const sections: ParsedAnalysisSection[] = []
  let currentSection: ParsedAnalysisSection | null = null

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      continue
    }

    const titleMatch = line.match(/^\*\*(.+?)\*\*$/)
    if (titleMatch) {
      currentSection = {
        title: titleMatch[1],
        bullets: [],
        paragraphs: [],
      }
      sections.push(currentSection)
      continue
    }

    if (!currentSection) {
      currentSection = {
        title: 'Overview',
        bullets: [],
        paragraphs: [],
      }
      sections.push(currentSection)
    }

    if (line.startsWith('• ')) {
      currentSection.bullets.push(line.slice(2))
    } else {
      currentSection.paragraphs.push(line)
    }
  }

  return sections
}

const buildCompetitorAnalysisHtml = (params: {
  userInput: string
  projectContext?: string
  competitors: Competitor[]
  content: string
}) => {
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const sections = parsePhaseContent(params.content)
  const competitorRows = params.competitors.length > 0
    ? params.competitors.map(competitor => `
        <tr>
          <td>${escapeHtml(competitor.name)}</td>
          <td>${escapeHtml(competitor.description)}</td>
          <td><a href="${escapeHtml(competitor.url)}">${escapeHtml(competitor.url)}</a></td>
        </tr>
      `).join('')
    : '<tr><td colspan="3">No competitors provided.</td></tr>'

  const analysisMarkup = sections.map(section => `
    <section class="analysis-section">
      <h2>${escapeHtml(section.title.toUpperCase())}</h2>
      ${section.paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('')}
      ${section.bullets.length > 0 ? `<ul>${section.bullets.map(bullet => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''}
    </section>
  `).join('')

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Competitor Analysis Report</title>
    <style>
      :root {
        color-scheme: dark;
        --background: #0e0f1a;
        --surface: #16182a;
        --surface-soft: #1c1f35;
        --text: #e8eaf0;
        --muted: #aeb4c2;
        --accent: #6c63ff;
        --border: rgba(108, 99, 255, 0.24);
      }

      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; }
      body {
        font-family: Inter, Arial, sans-serif;
        background: var(--background);
        color: var(--text);
        line-height: 1.6;
        padding: 40px 24px;
      }

      .page {
        max-width: 960px;
        margin: 0 auto;
      }

      h1 {
        margin: 0;
        color: var(--accent);
        font-size: 2rem;
      }

      .meta {
        margin: 8px 0 24px;
        color: var(--muted);
      }

      .context-box,
      .table-card,
      .analysis-section {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: 14px;
      }

      .context-box {
        margin-bottom: 24px;
        padding: 18px 20px;
        border-left: 4px solid var(--accent);
      }

      .context-box p {
        margin: 0 0 10px;
      }

      .context-box p:last-child {
        margin-bottom: 0;
      }

      .table-card {
        margin-bottom: 24px;
        overflow: hidden;
        page-break-inside: avoid;
      }

      table {
        width: 100%;
        border-collapse: collapse;
      }

      th,
      td {
        padding: 14px 16px;
        border-bottom: 1px solid var(--border);
        text-align: left;
        vertical-align: top;
      }

      th {
        background: var(--surface-soft);
        color: var(--accent);
        text-transform: uppercase;
        letter-spacing: 0.08em;
        font-size: 0.8rem;
      }

      td a {
        color: var(--accent);
        text-decoration: none;
      }

      .analysis-section {
        margin-bottom: 20px;
        padding: 20px;
        page-break-inside: avoid;
      }

      .analysis-section h2 {
        margin: 0 0 14px;
        color: var(--accent);
        font-size: 0.92rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }

      .analysis-section p {
        margin: 0 0 12px;
      }

      .analysis-section ul {
        margin: 0;
        padding-left: 20px;
      }

      .analysis-section li + li {
        margin-top: 8px;
      }

      footer {
        margin-top: 32px;
        padding-top: 18px;
        border-top: 1px solid var(--border);
        color: var(--muted);
        font-size: 0.92rem;
      }

      @media print {
        @page { margin: 0.6in; }
        html, body {
          background: #0e0f1a;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        body {
          padding: 0;
        }
        .page {
          max-width: none;
        }
      }
    </style>
  </head>
  <body>
    <main class="page">
      <header>
        <h1>Competitor Analysis Report</h1>
        <p class="meta">Generated by UXORA · ${escapeHtml(dateLabel)}</p>
      </header>
      <section class="context-box">
        <p><strong>Product description:</strong> ${escapeHtml(params.userInput)}</p>
        ${params.projectContext ? `<p><strong>Project context:</strong> ${escapeHtml(params.projectContext)}</p>` : ''}
      </section>
      <section class="table-card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>URL</th>
            </tr>
          </thead>
          <tbody>${competitorRows}</tbody>
        </table>
      </section>
      ${analysisMarkup}
      <footer>Generated by UXORA — AI-powered design thinking coach.</footer>
    </main>
  </body>
</html>`
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<CompetitorAnalysisResponse | { error: string }>,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const { userInput, projectContext, generateFull, competitors = [] } = req.body as CompetitorAnalysisRequest
    const { client, model } = getAIClient()

    if (!generateFull) {
      const completion = await client.chat.completions.create({
        model,
        temperature: 0.4,
        max_tokens: 900,
        messages: [
          { role: 'system', content: FIND_COMPETITORS_PROMPT },
          { role: 'user', content: [`Product description: ${userInput}`, projectContext ? `Project context: ${projectContext}` : ''].filter(Boolean).join('\n') },
        ],
      })
      const raw = completion.choices[0]?.message?.content ?? ''
      let parsed: CompetitorListResponse
      try {
        parsed = JSON.parse(stripCodeFences(raw)) as CompetitorListResponse
      } catch {
        parsed = {
          heading: '🔭 Competitor Analysis',
          intro: 'Here are some potential competitors based on your product description:',
          competitors: [],
          disclaimer: 'Please verify these competitors independently.',
        }
      }
      return res.status(200).json(parsed)
    }

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.5,
      max_tokens: 1400,
      messages: [
        { role: 'system', content: FULL_ANALYSIS_PROMPT },
        { role: 'user', content: [
          `Product description: ${userInput}`,
          projectContext ? `Project context: ${projectContext}` : '',
          competitors.length > 0
            ? `Competitors:\n${competitors.map(c => `- ${c.name} | ${c.url} | ${c.description}`).join('\n')}`
            : 'Competitors: none provided',
        ].filter(Boolean).join('\n\n') },
      ],
    })

    const raw = completion.choices[0]?.message?.content ?? ''
    let parsed: FullAnalysisModelResponse
    try {
      parsed = JSON.parse(stripCodeFences(raw)) as FullAnalysisModelResponse
    } catch {
      parsed = {
        heading: '🔭 Competitor Analysis',
        content: raw,
        htmlContent: '',
      }
    }
    const htmlContent = buildCompetitorAnalysisHtml({ userInput, projectContext, competitors, content: parsed.content })

    return res.status(200).json({
      heading: parsed.heading || '🔭 Your Competitor Analysis',
      content: parsed.content,
      htmlContent,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[competitive-analysis API]', message)
    return res.status(500).json({ error: 'Competitor analysis could not be completed. Please try again.' })
  }
}
