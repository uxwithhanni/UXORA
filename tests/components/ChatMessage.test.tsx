import React from 'react'
import { render, screen } from '@testing-library/react'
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
