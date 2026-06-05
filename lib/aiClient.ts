/**
 * Shared AI client for all API handlers.
 *
 * Provider priority:
 *  1. OpenCode (local, free models via opencode serve) — default
 *  2. Ollama (local, no key) — set AI_PROVIDER=ollama
 *  3. Groq (cloud, free key) — set AI_PROVIDER=groq + GROQ_API_KEY
 *
 * OpenCode exposes a REST API at http://localhost:4096.
 * We also expose a thin OpenAI-compatible wrapper so all handlers
 * can keep using the same `client.chat.completions.create()` interface.
 */
import OpenAI from 'openai'
import { spawn } from 'child_process'
import * as http from 'http'

export type AIProvider = 'opencode' | 'ollama' | 'groq'

export interface AIClientConfig {
  client: OpenAI
  model: string
  provider: AIProvider
}

// ─── OpenCode server lifecycle ───────────────────────────────────────────────

const OPENCODE_PORT = 4096
const OPENCODE_BASE = `http://127.0.0.1:${OPENCODE_PORT}`

let opencodeStarting: Promise<void> | null = null

async function isOpencodeRunning(): Promise<boolean> {
  return new Promise(resolve => {
    http.get(`${OPENCODE_BASE}/session`, res => {
      res.resume()
      resolve(res.statusCode !== undefined)
    }).on('error', () => resolve(false))
  })
}

async function ensureOpencodeRunning(): Promise<void> {
  if (await isOpencodeRunning()) return
  if (opencodeStarting) return opencodeStarting

  opencodeStarting = new Promise<void>((resolve, reject) => {
    const opencodeBin = process.env.OPENCODE_BIN ??
      `${process.env.HOME}/.opencode/bin/opencode`

    const proc = spawn(opencodeBin, ['serve', `--port=${OPENCODE_PORT}`], {
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env },
    })

    let resolved = false
    const timer = setTimeout(() => {
      if (!resolved) { resolved = true; reject(new Error('OpenCode server timed out')) }
    }, 10_000)

    const tryResolve = (chunk: Buffer) => {
      if (resolved) return
      if (chunk.toString().includes('listening')) {
        resolved = true
        clearTimeout(timer)
        opencodeStarting = null
        resolve()
      }
    }

    proc.stdout?.on('data', tryResolve)
    proc.stderr?.on('data', tryResolve)
    proc.on('error', err => {
      if (!resolved) { resolved = true; clearTimeout(timer); opencodeStarting = null; reject(err) }
    })
  })

  return opencodeStarting
}

// ─── OpenCode REST wrapper as OpenAI-compatible client ───────────────────────

const OPENCODE_MODEL_ID = process.env.OPENCODE_MODEL ?? 'deepseek-v4-flash-free'
const OPENCODE_PROVIDER_ID = 'opencode'

/**
 * Thin OpenAI-compatible shim that routes chat.completions.create()
 * through the opencode local server.
 */
function createOpencodeShim(): OpenAI {
  // We use a custom fetch that intercepts the OpenAI chat endpoint
  // and translates to opencode's session/prompt API.
  const customFetch: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input as Request).url
    if (!url.includes('/chat/completions')) {
      return fetch(input, init)
    }

    await ensureOpencodeRunning()

    const body = JSON.parse(init?.body as string ?? '{}')
    const messages: Array<{ role: string; content: string }> = body.messages ?? []
    // Combine all messages into a single prompt text for opencode
    const systemMsg = messages.find(m => m.role === 'system')?.content ?? ''
    const userMsgs = messages.filter(m => m.role !== 'system')
    const promptText = userMsgs.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n\n')
    const fullPrompt = systemMsg ? `${systemMsg}\n\n---\n\n${promptText}` : promptText

    // Create a new session
    const sessionRes = await fetch(`${OPENCODE_BASE}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    const session = await sessionRes.json() as { id: string }

    // Send prompt
    const promptRes = await fetch(`${OPENCODE_BASE}/session/${session.id}/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parts: [{ type: 'text', text: fullPrompt }],
        model: { providerID: OPENCODE_PROVIDER_ID, modelID: OPENCODE_MODEL_ID },
      }),
    })
    const promptData = await promptRes.json() as { parts?: Array<{ type: string; text?: string }> }

    // Extract text parts
    const text = (promptData.parts ?? [])
      .filter(p => p.type === 'text')
      .map(p => p.text ?? '')
      .join('')

    // Return in OpenAI response shape
    const openaiShape = {
      id: session.id,
      object: 'chat.completion',
      choices: [{
        index: 0,
        message: { role: 'assistant', content: text },
        finish_reason: 'stop',
      }],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    }

    return new Response(JSON.stringify(openaiShape), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new OpenAI({
    baseURL: 'http://localhost/v1', // intercepted by customFetch
    apiKey: 'opencode',
    fetch: customFetch,
  })
}

// ─── Public API ───────────────────────────────────────────────────────────────

export function getAIClient(): AIClientConfig {
  const provider = (process.env.AI_PROVIDER ?? 'opencode') as AIProvider

  if (provider === 'opencode') {
    return {
      client: createOpencodeShim(),
      model: OPENCODE_MODEL_ID,
      provider: 'opencode',
    }
  }

  if (provider === 'ollama') {
    return {
      client: new OpenAI({
        baseURL: 'http://localhost:11434/v1',
        apiKey: 'ollama',
      }),
      model: process.env.OLLAMA_MODEL ?? 'llama3.2',
      provider: 'ollama',
    }
  }

  // Groq
  const groqKey = process.env.GROQ_API_KEY
  if (!groqKey || groqKey === 'your-groq-api-key-here') {
    throw new Error('No AI provider configured. Run `opencode serve` locally, or set GROQ_API_KEY in .env.local.')
  }
  return {
    client: new OpenAI({
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
    }),
    model: 'meta-llama/llama-4-scout-17b-16e-instruct',
    provider: 'groq',
  }
}

/** Strip markdown code fences from model output before JSON.parse */
export function stripCodeFences(raw: string): string {
  return raw.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '').trim()
}
