/**
 * Safely read error info from a failed fetch Response.
 * Returns a user-friendly message string.
 */
export async function readApiError(res: Response): Promise<string> {
  let raw = ''
  try {
    raw = await res.text()
    const json = JSON.parse(raw)
    const msg: string = json.error ?? json.message ?? JSON.stringify(json)
    return friendlyMessage(msg, res.status)
  } catch {
    return friendlyMessage(raw || `HTTP ${res.status}`, res.status)
  }
}

function friendlyMessage(raw: string, status: number): string {
  const lower = raw.toLowerCase()

  if (lower.includes('gemini_api_key') || lower.includes('openai_api_key') || lower.includes('api key') || lower.includes('not configured')) {
    return `🔑 **API key not configured.**\n\nOpen \`.env.local\` and add your free Gemini key from [aistudio.google.com/apikey](https://aistudio.google.com/apikey), then restart the dev server.`
  }
  if (lower.includes('invalid_api_key') || lower.includes('incorrect api key') || (status === 401)) {
    return `🔑 **Invalid OpenAI API key.**\n\nCheck that the key in \`.env.local\` is correct. Keys start with \`sk-\`. Get a new key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys).`
  }
  if (lower.includes('rate limit') || status === 429) {
    return `⏳ **Rate limit reached.**\n\nYour OpenAI account has hit its request limit. Wait a moment and try again, or check your usage at [platform.openai.com/usage](https://platform.openai.com/usage).`
  }
  if (lower.includes('insufficient_quota') || lower.includes('quota')) {
    return `💳 **OpenAI quota exceeded.**\n\nYour account has run out of credits. Add billing details at [platform.openai.com/billing](https://platform.openai.com/billing).`
  }
  if (lower.includes('model') && lower.includes('not found')) {
    return `🤖 **AI model unavailable.** The requested model is not available on your account. This is usually temporary — please try again.`
  }
  if (status >= 500) {
    return `�� **Server error (${status}).**\n\nSomething went wrong on the server. Technical detail: ${raw.slice(0, 200)}`
  }
  return raw.length > 0 ? raw : `Unexpected error (HTTP ${status}). Please try again.`
}
