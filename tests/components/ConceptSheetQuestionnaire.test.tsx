import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConceptSheetQuestionnaire from '../../components/ConceptSheetQuestionnaire'

describe('ConceptSheetQuestionnaire', () => {
  test('collects structured answers including multi-entry fields', async () => {
    const user = userEvent.setup()
    const onSubmit = jest.fn()

    render(<ConceptSheetQuestionnaire onSubmit={onSubmit} onSkip={() => {}} />)

    await user.type(screen.getByLabelText('Product name / Working title'), 'Campus Planner')
    await user.type(screen.getByLabelText('Summarize your product in 2-3 sentences'), 'A study planning tool for students.')
    await user.type(screen.getByLabelText('Target group 1 description'), 'Students')

    await user.click(screen.getByRole('button', { name: 'Add another target group' }))
    await user.selectOptions(screen.getByLabelText('Target group 2 type'), 'Secondary')
    await user.type(screen.getByLabelText('Target group 2 description'), 'Mentors')

    await user.type(screen.getByLabelText('Need 1'), 'Scheduling')
    await user.click(screen.getByRole('button', { name: 'Add another need' }))
    await user.type(screen.getByLabelText('Need 2'), 'Progress tracking')

    await user.click(screen.getByRole('button', { name: 'Submit' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      productName: 'Campus Planner',
      summary: 'A study planning tool for students.',
      targetGroups: [
        { type: 'Primary', description: 'Students' },
        { type: 'Secondary', description: 'Mentors' },
      ],
      needs: ['Scheduling', 'Progress tracking'],
      painPoints: [],
    }))
  })
})
