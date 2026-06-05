import { getNextActions, getSelectedMethodActions } from '../../pages/[projectId]/define'

describe('define helpers', () => {
  test('returns the correct next actions for generated personas', () => {
    expect(getNextActions('personas')).toEqual([
      'Create User Journey template',
      'Generate user stories',
      'Generate problem statements',
      'Complete Define',
    ])
  })

  test('maps selected methods to the supported follow-up actions', () => {
    expect(getSelectedMethodActions(['persona', 'customer-journey-map', 'problem-statement', 'user-story'])).toEqual([
      'Create persona template',
      'Create Customer Journey Map template',
      'Generate user stories',
      'Generate problem statements',
      'Complete Define',
    ])
  })
})
