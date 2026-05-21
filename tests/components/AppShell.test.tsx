import React from 'react'
import { render, screen } from '@testing-library/react'
import AppShell from '../../components/AppShell'

// Mock router
jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', query: {}, push: jest.fn(), replace: jest.fn() }) }))
// Mock auth so AuthGuard passes
jest.mock('../../lib/auth', () => ({ getCurrentUser: () => ({ username: 'alice' }) }))
// Mock storage (LeftNav calls listProjects)
jest.mock('../../lib/storage', () => ({ listProjects: () => Promise.resolve([]) }))

test('renders children', () => {
  render(<AppShell><div>Hello World</div></AppShell>)
  expect(screen.getByText('Hello World')).toBeInTheDocument()
})

test('renders UXORA brand in sidebar', () => {
  render(<AppShell><div>x</div></AppShell>)
  expect(screen.getByText('UXORA')).toBeInTheDocument()
})
