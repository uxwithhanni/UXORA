import type { NextApiRequest, NextApiResponse } from 'next'
import { getAIClient, stripCodeFences } from '../../lib/aiClient'

export interface ResearchRequest {
  userInput: string
  projectContext?: string
  uploadedFiles?: string[]
}

export interface ResearchResponse {
  heading: string
  content: string
  htmlContent: string
}

interface ResearchSection {
  title: string
  bullets: string[]
}

interface ResearchModelResponse {
  heading: string
  sections: ResearchSection[]
}

const SYSTEM_PROMPT = `You are UXORA, an expert UX research strategist and market researcher.
Return raw JSON only with no markdown code fences.
Use this exact schema:
{
  "heading": "🔬 Your Research",
  "sections": [
    { "title": "Executive Summary", "bullets": ["...", "..."] },
    { "title": "Market Context", "bullets": ["...", "..."] },
    { "title": "Potential User Groups", "bullets": ["...", "..."] },
    { "title": "Key Insights", "bullets": ["...", "..."] },
    { "title": "Research Recommendations", "bullets": ["...", "..."] }
  ]
}
Always include the five sections above in that order. Each section should have 2-5 concise, practical bullets tailored to the user's context.`



const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

const formatSectionsAsContent = (sections: ResearchSection[]) => sections
  .map(section => [
    `**${section.title}**`,
    ...section.bullets.map(bullet => `• ${bullet}`),
  ].join('\n'))
  .join('\n\n')

const buildResearchHtml = (params: {
  userInput: string
  projectContext?: string
  uploadedFiles?: string[]
  sections: ResearchSection[]
}) => {
  const dateLabel = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const contextItems = [
    `<p><strong>User input:</strong> ${escapeHtml(params.userInput)}</p>`,
    params.projectContext ? `<p><strong>Project context:</strong> ${escapeHtml(params.projectContext)}</p>` : '',
    params.uploadedFiles && params.uploadedFiles.length > 0
      ? `<p><strong>Uploaded files:</strong> ${params.uploadedFiles.map(file => escapeHtml(file)).join(', ')}</p>`
      : '',
  ].filter(Boolean).join('')

  const sectionMarkup = params.sections.map(section => `
    <section class="report-section">
      <h2>${escapeHtml(section.title.toUpperCase())}</h2>
      <ul>
        ${section.bullets.map(bullet => `<li>${escapeHtml(bullet)}</li>`).join('')}
      </ul>
    </section>
  `).join('')

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Research Report</title>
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
        max-width: 920px;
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

      .context-box {
        margin-bottom: 28px;
        padding: 18px 20px;
        background: var(--surface);
        border-left: 4px solid var(--accent);
        border-radius: 12px;
      }

      .context-box p {
        margin: 0 0 10px;
      }

      .context-box p:last-child {
        margin-bottom: 0;
      }

      .report-section {
        margin-bottom: 24px;
        padding: 20px;
        background: var(--surface-soft);
        border: 1px solid var(--border);
        border-radius: 14px;
        page-break-inside: avoid;
      }

      .report-section h2 {
        margin: 0 0 14px;
        color: var(--accent);
        font-size: 0.92rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
      }

      .report-section ul {
        margin: 0;
        padding-left: 20px;
      }

      .report-section li + li {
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
        <h1>Research Report</h1>
        <p class="meta">Generated by UXORA · ${escapeHtml(dateLabel)}</p>
      </header>
      <section class="context-box">${contextItems}</section>
      ${sectionMarkup}
      <footer>Generated by UXORA — AI-powered design thinking coach.</footer>
    </main>
  </body>
</html>`
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ResearchResponse | { error: string }>,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const { userInput, projectContext, uploadedFiles } = req.body as ResearchRequest
    const prompt = [
      `User input: ${userInput}`,
      projectContext ? `Project context: ${projectContext}` : '',
      uploadedFiles && uploadedFiles.length > 0 ? `Uploaded files: ${uploadedFiles.join(', ')}` : '',
    ].filter(Boolean).join('\n')

    const { client, model } = getAIClient()
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.6,
      max_tokens: 1200,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
    })

    const raw = completion.choices[0]?.message?.content ?? ''
    let parsed: ResearchModelResponse
    try {
      parsed = JSON.parse(stripCodeFences(raw)) as ResearchModelResponse
    } catch {
      parsed = {
        heading: '🔬 Research Findings',
        sections: [{ title: 'Research Findings', bullets: raw.split('\n').filter(l => l.trim()).slice(0, 10) }],
      }
    }
    const sections = parsed.sections ?? []
    const content = formatSectionsAsContent(sections)
    const htmlContent = buildResearchHtml({ userInput, projectContext, uploadedFiles, sections })

    return res.status(200).json({
      heading: parsed.heading || '🔬 Your Research',
      content,
      htmlContent,
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[research API]', message)
    return res.status(500).json({ error: 'Research could not be completed. Please try again.' })
  }
}
