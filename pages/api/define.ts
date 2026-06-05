import type { NextApiRequest, NextApiResponse } from 'next'
import { getAIClient, stripCodeFences } from '../../lib/aiClient'

export type DefineRequestType = 'personas' | 'user-journeys' | 'customer-journey-maps' | 'user-stories' | 'problem-statements' | 'pov-statements'

export interface DefineRequest {
  type: DefineRequestType
  userInput: string
  selectedFields?: string[]
  uploadedFiles?: string[]
  projectContext?: string
}

/** Disable Next.js auto body parser so we can sanitize before JSON.parse */
export const config = { api: { bodyParser: false } }

/** Strip control chars that break JSON.parse, then parse */
async function parseBody(req: NextApiRequest): Promise<DefineRequest> {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk: Buffer) => { raw += chunk.toString('utf8') })
    req.on('end', () => {
      try {
        // Remove control characters except \t \n \r which are valid in JSON strings
        const sanitized = raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ')
        resolve(JSON.parse(sanitized) as DefineRequest)
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

export interface DefineDocument {
  filename: string
  htmlContent: string
}

export interface DefineResponse {
  heading: string
  content: string
  htmlContent: string
  documents?: DefineDocument[]
}

interface ModelResponse {
  heading?: string
  content?: string
  htmlContent?: string
  documents?: DefineDocument[]
}



const TYPE_INSTRUCTIONS: Record<DefineRequestType, string> = {
  personas: `Generate 2-3 realistic personas based on the research context and selectedFields.
The content must use persona sections such as Name, Basic Data, Goals, Pain Points, Motivations, Behaviours, Quote.
For each persona, include a placeholder profile image using this exact HTML snippet inside the persona card:
<div style="width:120px;height:120px;border-radius:50%;background:linear-gradient(135deg,#6c63ff,#3b82f6);display:flex;align-items:center;justify-content:center;font-size:48px;margin-bottom:12px;">👤</div>
The htmlContent must be a full printable dark-theme HTML document with persona cards, each including the photo placeholder above the name.
Do not include documents for this type.`,
  'user-journeys': `Generate 2 user journey templates based on the selectedFields and userInput.
The content must include clear phase-based sections with touchpoints, channels, emotions, and duration when relevant.
The htmlContent must be a full printable dark-theme HTML overview document.
Also return documents with exactly 2 printable HTML files named UserJourney1.pdf and UserJourney2.pdf.`,
  'customer-journey-maps': `Generate detailed customer journey map templates based on the selectedFields and userInput.
The content must cover phases, touchpoints, channels, emotions, pain points, opportunities, and stakeholders when relevant.
The htmlContent must be a full printable dark-theme HTML overview document.
Also return multiple printable documents, each with a descriptive filename ending in .pdf.`,
  'user-stories': `Generate structured user stories grouped by user group.
Use the format "As a [type], I want [goal], so that [benefit]".
The content must group stories under headings such as Primary User Group and Secondary User Group.
The htmlContent must be a full printable dark-theme HTML document.
Also return documents named PrimaryUsergroupUserStories.pdf and SecondaryUsergroupUserStories.pdf.`,
  'problem-statements': `Generate strong problem statements grounded in user research.
The content must include concise problem statements and supporting rationale.
The htmlContent must be a full printable dark-theme HTML document.
Also return at least one printable document, such as ProblemStatement1.pdf.`,
  'pov-statements': `Generate 2-3 Point of View (POV) statements using the format "[User] needs [need] because [insight]."
Base them on the research context and project goals.
The content must show each POV statement clearly, followed by a brief explanation of the insight behind it.
The htmlContent must be a full printable dark-theme HTML document.
Also return at least one printable document named POVStatements.pdf.`,
}

const SYSTEM_PROMPT = `You are UXORA, an expert UX strategist and design thinking coach.
Return raw JSON only with no markdown code fences.
Use this exact schema:
{
  "heading": "A short descriptive title for the output, e.g. 'Generated Personas', 'User Stories', 'Problem Statements', 'POV Statements'. Never use 'UXORA' as the heading.",
  "content": "PhaseContent markdown with headings written as **Title** on their own line and bullets starting with • ",
  "htmlContent": "Complete printable HTML document in dark theme. Use background #0e0f1a, text #e8eaf0, accent #6c63ff, and a premium report layout suitable for printing.",
  "documents": [
    { "filename": "Example.pdf", "htmlContent": "Complete printable HTML document" }
  ]
}
Only include documents when the request type asks for them.
Never wrap the JSON in markdown.
Ensure htmlContent and every document htmlContent are complete HTML documents with <!DOCTYPE html>.`

function isDefineType(value: string): value is DefineRequestType {
  return value === 'personas' || value === 'user-journeys' || value === 'customer-journey-maps' || value === 'user-stories' || value === 'problem-statements' || value === 'pov-statements'
}

/** Authoritative headings — never trust the AI to name its own output correctly */
const TYPE_HEADINGS: Record<DefineRequestType, string> = {
  'personas':              '👤 Generated Personas',
  'user-journeys':         '🗺️ User Journeys',
  'customer-journey-maps': '🧭 Customer Journey Maps',
  'user-stories':          '📖 User Stories',
  'problem-statements':    '❗ Problem Statements',
  'pov-statements':        '💡 POV Statements',
}

function normalizeResponse(parsed: ModelResponse, type: DefineRequestType): DefineResponse {
  const documents = Array.isArray(parsed.documents)
    ? parsed.documents.filter(doc => typeof doc?.filename === 'string' && typeof doc?.htmlContent === 'string')
    : undefined

  return {
    heading: TYPE_HEADINGS[type],
    content: parsed.content || '',
    htmlContent: parsed.htmlContent || '<!DOCTYPE html><html><head><title>Define Output</title></head><body></body></html>',
    ...(documents && documents.length > 0 ? { documents } : {}),
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<DefineResponse | { error: string }>,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const { type, userInput, selectedFields, uploadedFiles, projectContext } = await parseBody(req)
    if (!isDefineType(type)) {
      return res.status(500).json({ error: 'Unsupported define request type.' })
    }

    const prompt = [
      `Type: ${type}`,
      `User input: ${userInput}`,
      selectedFields && selectedFields.length > 0 ? `Selected template fields: ${selectedFields.join(', ')}` : '',
      uploadedFiles && uploadedFiles.length > 0 ? `Uploaded files: ${uploadedFiles.join(', ')}` : '',
      projectContext ? `Project context: ${projectContext}` : '',
      `Type-specific instructions: ${TYPE_INSTRUCTIONS[type]}`,
    ].filter(Boolean).join('\n')

    const { client, model } = getAIClient()

    // Try with JSON mode enforced; fall back without it for models that don't support it
    let raw = ''
    try {
      const completion = await client.chat.completions.create({
        model,
        temperature: 0.7,
        max_tokens: 2400,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
      })
      raw = completion.choices[0]?.message?.content ?? ''
    } catch {
      // Model doesn't support response_format — retry without it
      const completion = await client.chat.completions.create({
        model,
        temperature: 0.7,
        max_tokens: 2400,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + '\nIMPORTANT: Your entire response must be a single valid JSON object. Do not write any text outside the JSON.' },
          { role: 'user', content: prompt },
        ],
      })
      raw = completion.choices[0]?.message?.content ?? ''
    }
    const cleaned = stripCodeFences(raw)
    let parsed: ModelResponse
    try {
      parsed = JSON.parse(cleaned) as ModelResponse
    } catch {
      // AI returned plain text instead of JSON — wrap it as a valid response
      parsed = { heading: '', content: cleaned, htmlContent: '', documents: [] }
    }
    return res.status(200).json(normalizeResponse(parsed, type))
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return res.status(500).json({ error: message })
  }
}
