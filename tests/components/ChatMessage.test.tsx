import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChatMessage from '../../components/ChatMessage'

const base = {
  id: '1',
  role: 'assistant' as const,
  heading: 'Welcome to UXORA',
  content: 'This is the content',
  createdAt: new Date().toISOString(),
  actions: [],
}

test('renders heading and content', () => {
  render(<ChatMessage entry={base} onAction={() => {}} />)
  expect(screen.getByText('Welcome to UXORA')).toBeInTheDocument()
  expect(screen.getByText('This is the content')).toBeInTheDocument()
})

test('renders user message without heading', () => {
  render(<ChatMessage entry={{ ...base, role: 'user', heading: undefined }} onAction={() => {}} />)
  expect(screen.getByText('This is the content')).toBeInTheDocument()
})

test('renders action buttons', () => {
  render(<ChatMessage entry={{ ...base, actions: ['Option A', 'Option B'] }} onAction={() => {}} />)
  expect(screen.getByText('Option A')).toBeInTheDocument()
  expect(screen.getByText('Option B')).toBeInTheDocument()
})

test('encodes checkbox selections before forwarding the action', async () => {
  const user = userEvent.setup()
  const onAction = jest.fn()

  render(
    <ChatMessage
      entry={{
        ...base,
        checkboxList: [
          { id: 'persona', label: 'Persona', checked: true },
          { id: 'problem-statement', label: 'Problem Statement' },
        ],
        checkboxAction: 'Continue',
        actions: ['Create persona template'],
      }}
      onAction={onAction}
    />,
  )

  await user.click(screen.getByRole('checkbox', { name: 'Problem Statement' }))
  await user.click(screen.getByRole('button', { name: 'Continue' }))

  expect(onAction).toHaveBeenCalledWith('__checkbox:Continue:persona,problem-statement')
  expect(screen.getByText('Create persona template')).toBeInTheDocument()
})

test('renders the concept sheet questionnaire and encodes submitted answers', async () => {
  const user = userEvent.setup()
  const onAction = jest.fn()

  render(
    <ChatMessage
      entry={{
        ...base,
        showConceptQuestionnaire: true,
      }}
      onAction={onAction}
    />,
  )

  expect(screen.getByText('Questionnaire')).toBeInTheDocument()
  expect(screen.queryByText('This is the content')).not.toBeInTheDocument()

  await user.type(screen.getByLabelText('Product name / Working title'), 'Campus Planner')
  await user.click(screen.getByRole('button', { name: 'Submit' }))

  expect(onAction).toHaveBeenCalledTimes(1)
  const payload = onAction.mock.calls[0][0] as string
  expect(payload.startsWith('__conceptSubmit__:')).toBe(true)
  expect(JSON.parse(payload.replace('__conceptSubmit__:', ''))).toEqual(
    expect.objectContaining({ productName: 'Campus Planner' }),
  )
})

test('forwards concept questionnaire skip to define features', async () => {
  const user = userEvent.setup()
  const onAction = jest.fn()

  render(
    <ChatMessage
      entry={{
        ...base,
        showConceptQuestionnaire: true,
      }}
      onAction={onAction}
    />,
  )

  await user.click(screen.getByRole('button', { name: 'Skip questionnaire' }))

  expect(onAction).toHaveBeenCalledWith('Define features')
})
