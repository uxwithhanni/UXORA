import type { NextApiRequest, NextApiResponse } from 'next'

const mockCreate = jest.fn()

jest.mock('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: mockCreate,
      },
    },
  })),
}))

import handler from '../../../pages/api/define'

const createResponse = () => {
  const res = {} as NextApiResponse & { statusCode?: number; body?: unknown }
  res.status = jest.fn().mockImplementation((code: number) => {
    res.statusCode = code
    return res
  }) as NextApiResponse['status']
  res.json = jest.fn().mockImplementation((body: unknown) => {
    res.body = body
    return res
  }) as NextApiResponse['json']
  return res
}

describe('/api/define', () => {
  const originalApiKey = process.env.OPENAI_API_KEY

  beforeEach(() => {
    jest.clearAllMocks()
    process.env.OPENAI_API_KEY = 'test-key'
  })

  afterAll(() => {
    process.env.OPENAI_API_KEY = originalApiKey
  })

  test('returns 405 for non-POST requests', async () => {
    const req = { method: 'GET' } as NextApiRequest
    const res = createResponse()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(405)
    expect(res.body).toEqual({ error: 'Method not allowed' })
  })

  test('returns 500 when OPENAI_API_KEY is missing', async () => {
    delete process.env.OPENAI_API_KEY
    const req = { method: 'POST', body: { type: 'personas', userInput: 'Founders in fintech' } } as NextApiRequest
    const res = createResponse()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.body).toEqual({ error: 'OPENAI_API_KEY is not configured. Add it to .env.local.' })
  })

  test('returns parsed persona content from the model response', async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: '```json\n{"heading":"👤 Personas","content":"**Persona 1**\\n• Goal one","htmlContent":"<!DOCTYPE html><html><head><title>Persona Cards</title></head><body>Persona</body></html>"}\n```',
          },
        },
      ],
    })

    const req = {
      method: 'POST',
      body: {
        type: 'personas',
        userInput: 'Parents managing school pickup routines',
        selectedFields: ['image', 'goals-needs'],
        uploadedFiles: ['interviews.pdf'],
      },
    } as NextApiRequest
    const res = createResponse()

    await handler(req, res)

    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ model: 'gpt-4o' }))
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.body).toEqual({
      heading: '👤 Personas',
      content: '**Persona 1**\n• Goal one',
      htmlContent: '<!DOCTYPE html><html><head><title>Persona Cards</title></head><body>Persona</body></html>',
    })
  })

  test('returns optional printable documents when present', async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              heading: '📖 User Stories',
              content: '**Primary User Group**\n• As a parent, I want pickup reminders, so that I never miss a change.',
              htmlContent: '<!DOCTYPE html><html><head><title>User Stories</title></head><body>Main</body></html>',
              documents: [
                { filename: 'PrimaryUsergroupUserStories.pdf', htmlContent: '<html><body>Primary</body></html>' },
                { filename: 'SecondaryUsergroupUserStories.pdf', htmlContent: '<html><body>Secondary</body></html>' },
              ],
            }),
          },
        },
      ],
    })

    const req = {
      method: 'POST',
      body: {
        type: 'user-stories',
        userInput: 'Use interview notes to create user stories.',
      },
    } as NextApiRequest
    const res = createResponse()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.body).toEqual({
      heading: '📖 User Stories',
      content: '**Primary User Group**\n• As a parent, I want pickup reminders, so that I never miss a change.',
      htmlContent: '<!DOCTYPE html><html><head><title>User Stories</title></head><body>Main</body></html>',
      documents: [
        { filename: 'PrimaryUsergroupUserStories.pdf', htmlContent: '<html><body>Primary</body></html>' },
        { filename: 'SecondaryUsergroupUserStories.pdf', htmlContent: '<html><body>Secondary</body></html>' },
      ],
    })
  })
})
