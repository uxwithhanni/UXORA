import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CheckboxCard from '../../components/CheckboxCard'

const items = [
  { id: 'image', label: 'Image', required: true },
  { id: 'quote', label: 'Quote or Motto' },
  { id: 'behavior', label: 'Behavior' },
]

describe('CheckboxCard', () => {
  test('pre-checks and disables required items', () => {
    render(<CheckboxCard items={items} action="Continue" onAction={() => {}} />)

    const requiredItem = screen.getByRole('checkbox', { name: 'Image' })
    expect(requiredItem).toHaveAttribute('aria-checked', 'true')
    expect(requiredItem).toBeDisabled()
  })

  test('submits the currently selected items', async () => {
    const user = userEvent.setup()
    const onAction = jest.fn()

    render(<CheckboxCard items={items} action="Fill template with your information" onAction={onAction} />)

    await user.click(screen.getByRole('checkbox', { name: 'Quote or Motto' }))
    await user.click(screen.getByRole('button', { name: 'Fill template with your information' }))

    expect(onAction).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'image', label: 'Image' }),
      expect.objectContaining({ id: 'quote', label: 'Quote or Motto' }),
    ])
  })
})
