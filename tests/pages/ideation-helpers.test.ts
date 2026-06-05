import {
  CONTENT_VERSION_DATE,
  getInitialIdeationEntry,
  getIdeationMethodDetails,
  getIdeationResponse,
} from '../../pages/[projectId]/ideation'

describe('ideation helpers', () => {
  test('returns the exact initial ideation entry', () => {
    expect(getInitialIdeationEntry()).toEqual({
      role: 'assistant',
      heading: '💡 Ideation',
      isAdapted: true,
      content: `Let's go! 🏁

In the previous phase, you already have a good foundation for your product. In this phase, you will now develop concrete product ideas for your user's problems.

**Tip**
Inspiration requires good impulses and creative minds. It is best to schedule a workshop for this.
• ~ 2 weeks. Preparation, execution, and follow-up take time.
• Plan the workshop with enough lead time if you need specific participants.

How would you like to proceed?`,
      actions: ['Plan ideation workshop', 'Generate ideas', 'Complete Ideation'],
    })
  })

  test('provides static method details for ideation and clustering methods', () => {
    expect(getIdeationMethodDetails('SCAMPER')).toMatchObject({
      heading: '🔀 SCAMPER',
    })
    expect(getIdeationMethodDetails('Risk/Reward chart')).toMatchObject({
      heading: '⚖️ Risk/Reward chart',
    })
  })

  test('maps actions to the expected assistant responses', () => {
    expect(getIdeationResponse('Plan ideation workshop')).toMatchObject({
      heading: '🗓️ Plan ideation workshop',
      actions: ['Generate ideas', 'Cluster and evaluate ideas', 'Complete Ideation'],
    })
    expect(getIdeationResponse('Cluster and evaluate ideas')).toMatchObject({
      heading: '🗂️ Cluster and evaluate ideas',
      learnMoreActions: ['Card Sorting', 'Affinity Mapping', 'Mind Mapping', 'Themecluster', 'Heatmap', 'Pairwise comparison', 'Risk/Reward chart', 'User Value Ranking'],
    })
  })

  test('exposes the current content version date', () => {
    expect(CONTENT_VERSION_DATE).toBe('2026-05-25T12:00:00.000Z')
  })
})
