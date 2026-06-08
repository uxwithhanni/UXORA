import type { NextApiRequest, NextApiResponse } from 'next'
import OpenAI from 'openai'

export interface GenerateDesignImagesRequest {
  proposalsText: string
  projectContext?: string
}

export interface GenerateDesignImagesResponse {
  images: Array<{ label: string; url: string }>
}

const IMAGE_LABELS = [
  'Design proposal 1',
  'Design proposal 2',
  'Design proposal 3',
]

/**
 * Extracts the first N screen names from proposals text to use as DALL-E prompt labels.
 */
function extractScreenNames(text: string): string[] {
  const lines = text.split('\n').filter(Boolean)
  const names: string[] = []

  for (const line of lines) {
    // Match lines that look like proposal headings: "1.", "**Screen", "Screen:", "Proposal 1:"
    const match = line.match(/^(?:\*{1,2}|\d+[.)]\s*|#+\s*)?([A-Z][^•\n]{3,50}?)(?:\*{1,2})?[:\-]?\s*$/)
    if (match && match[1]) {
      const candidate = match[1].trim()
      if (candidate.split(' ').length <= 6 && !candidate.startsWith('Based') && !candidate.startsWith('Here')) {
        names.push(candidate)
        if (names.length >= 2) break
      }
    }
  }

  return names.length > 0 ? names : ['Key screen 1', 'Key screen 2']
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<GenerateDesignImagesResponse | { error: string }>,
) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const { proposalsText, projectContext } = req.body as GenerateDesignImagesRequest

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey || apiKey === 'your-openai-api-key-here') {
    // Graceful degradation — no images when key is absent
    res.status(200).json({ images: [] })
    return
  }

  const client = new OpenAI({ apiKey })
  const screenNames = extractScreenNames(proposalsText)
  const productHint = projectContext?.split('\n')[0]?.replace('Project: ', '') ?? 'product'

  const basePrompt = `Clean, minimal UI wireframe design mockup. White background, very light gray (#f0f0f0) fill for containers and cards, dark gray (#333) text labels, thin gray borders. Professional, modern app interface layout. No photographs, no illustrations, no colour fills. Style: flat wireframe sketch with clear component labels.`

  try {
    const imageRequests = screenNames.slice(0, 2).map((name, i) =>
      client.images.generate({
        model: 'dall-e-3',
        prompt: `${basePrompt} Screen: "${name}" for a ${productHint} application. Show realistic UI layout with header, navigation elements, content areas, and action buttons as labeled wireframe boxes.`,
        n: 1,
        size: '1024x1024',
        response_format: 'url',
      }).then(r => ({
        label: name || IMAGE_LABELS[i] || `Design ${i + 1}`,
        url: r.data?.[0]?.url ?? '',
      })).catch(() => null)
    )

    const results = await Promise.all(imageRequests)
    const images = results.filter((r): r is { label: string; url: string } => r !== null && r.url !== '')

    res.status(200).json({ images })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    // Return empty rather than 500 — images are optional
    console.error('[generate-design-images]', message)
    res.status(200).json({ images: [] })
  }
}
