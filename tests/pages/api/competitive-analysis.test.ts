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

import handler from '../../../pages/api/competitive-analysis'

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

describe('/api/competitive-analysis', () => {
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

  test('returns competitor list when generateFull is not enabled', async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: '```json\n{"heading":"🔭 Competitor Analysis","intro":"Based on your information, I have been able to find the following competitors:","competitors":[{"name":"Typeform","url":"https://www.typeform.com","description":"Form builder with conversational UX"}],"disclaimer":"Verify URLs before sharing externally."}\n```',
          },
        },
      ],
    })

    const req = {
      method: 'POST',
      body: {
        userInput: 'A product discovery and research assistant',
      },
    } as NextApiRequest
    const res = createResponse()

    await handler(req, res)

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gpt-4o',
      }),
    )
    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.body).toEqual({
      heading: '🔭 Competitor Analysis',
      intro: 'Based on your information, I have been able to find the following competitors:',
      competitors: [
        {
          name: 'Typeform',
          url: 'https://www.typeform.com',
          description: 'Form builder with conversational UX',
        },
      ],
      disclaimer: 'Verify URLs before sharing externally.',
    })
  })

  test('builds full analysis HTML when generateFull is true', async () => {
    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: '{"heading":"🔭 Your Competitor Analysis","content":"**Strengths**\\n• Strong onboarding\\n\\n**Weaknesses**\\n• Limited collaboration","htmlContent":"ignored"}',
          },
        },
      ],
    })

    const req = {
      method: 'POST',
      body: {
        userInput: 'A UX research planning assistant',
        projectContext: 'Helps teams structure discovery work',
        generateFull: true,
        competitors: [
          {
            name: 'Maze',
            url: 'https://maze.co',
            description: 'Research testing platform for product teams',
          },
        ],
      },
    } as NextApiRequest
    const res = createResponse()

    await handler(req, res)

    expect(res.status).toHaveBeenCalledWith(200)
    expect(res.body).toEqual(
      expect.objectContaining({
        heading: '🔭 Your Competitor Analysis',
        content: '**Strengths**\n• Strong onboarding\n\n**Weaknesses**\n• Limited collaboration',
        htmlContent: expect.stringContaining('<title>Competitor Analysis Report</title>'),
      }),
    )
    expect((res.body as { htmlContent: string }).htmlContent).toContain('Competitor Analysis Report')
    expect((res.body as { htmlContent: string }).htmlContent).toContain('Maze')
    expect((res.body as { htmlContent: string }).htmlContent).toContain('https://maze.co')
    expect((res.body as { htmlContent: string }).htmlContent).toContain('A UX research planning assistant')
  })
})
