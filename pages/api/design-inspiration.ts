import type { NextApiRequest, NextApiResponse } from 'next'
import { getAIClient, stripCodeFences } from '../../lib/aiClient'

export interface DesignInspirationRequest {
  projectContext?: string
}

interface InspirationSource {
  name: string
  url: string
  description: string
}

export interface DesignInspirationResponse {
  heading: string
  intro: string
  sources: InspirationSource[]
  disclaimer: string
}

const SYSTEM_PROMPT = `You are UXORA, an expert UX/UI designer and design researcher.
Return raw JSON only — no markdown code fences, no extra text.
Use exactly this schema:
{
  "heading": "🔗 Design inspiration",
  "intro": "Based on your product concept, I have curated the following design inspiration sources:",
  "sources": [
    { "name": "Website Name", "url": "https://actual-url.com", "description": "One sentence about why it is relevant to this product and what to look for." }
  ],
  "disclaimer": "Short note reminding the user to check links are current and to adapt ideas to their own context."
}
Find 5-8 real, well-known design resources, design systems, or product inspirations. Include a mix of: direct product competitors, leading design systems (e.g., Material Design, Human Interface Guidelines), UI pattern libraries, and relevant product showcases (e.g., Dribbble, Mobbin). Prefer well-known, stable URLs. Keep descriptions concise and specific to the product concept.`

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<DesignInspirationResponse | { error: string }>,
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const { projectContext } = req.body as DesignInspirationRequest

  const userPrompt = projectContext
    ? `Find design inspiration sources for this product:\n\n${projectContext.slice(0, 800)}`
    : 'Find design inspiration sources for a general SaaS product.'

  let aiConfig
  try {
    aiConfig = getAIClient()
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'AI not configured'
    res.status(500).json({ error: message })
    return
  }

  try {
    const completion = await aiConfig.client.chat.completions.create({
      model: aiConfig.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.5,
    })

    const raw = completion.choices[0]?.message?.content ?? ''
    const cleaned = stripCodeFences(raw)

    let parsed: DesignInspirationResponse
    try {
      parsed = JSON.parse(cleaned) as DesignInspirationResponse
      // Normalise: API might return `competitors` instead of `sources` (model confusion)
      if (!parsed.sources && (parsed as unknown as { competitors?: InspirationSource[] }).competitors) {
        parsed.sources = (parsed as unknown as { competitors: InspirationSource[] }).competitors
      }
    } catch {
      parsed = {
        heading: '🔗 Design inspiration',
        intro: 'Here are some design inspiration sources relevant to your product:',
        sources: [
          { name: 'Mobbin', url: 'https://mobbin.com', description: 'Curated library of real-world app UI patterns and flows.' },
          { name: 'Dribbble', url: 'https://dribbble.com', description: 'Design inspiration showcase with UI, UX and product designs.' },
          { name: 'Material Design', url: 'https://m3.material.io', description: "Google's design system with comprehensive component guidelines." },
          { name: 'Human Interface Guidelines', url: 'https://developer.apple.com/design/human-interface-guidelines', description: "Apple's guidelines for designing intuitive, consistent interfaces." },
          { name: 'Refactoring UI', url: 'https://refactoringui.com', description: 'Practical design tips for developers building production UIs.' },
        ],
        disclaimer: 'Please verify all links are current and adapt inspiration to your own product context.',
      }
    }

    res.status(200).json(parsed)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: `Something went wrong on the server. Technical detail: ${message}` })
  }
}
