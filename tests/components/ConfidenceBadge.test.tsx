import React from 'react'
import { render, screen } from '@testing-library/react'
import ConfidenceBadge from '../../components/ConfidenceBadge'

test('renders low confidence badge', () => {
  render(<ConfidenceBadge level="low" />)
  expect(screen.getByText('Uncertainties detected')).toBeInTheDocument()
})

test('renders medium confidence badge', () => {
  render(<ConfidenceBadge level="medium" />)
  expect(screen.getByText('Possible uncertainties')).toBeInTheDocument()
})

test('renders high confidence badge', () => {
  render(<ConfidenceBadge level="high" />)
  expect(screen.getByText('Confident')).toBeInTheDocument()
})

test('renders suggestion badge', () => {
  render(<ConfidenceBadge isSuggestion />)
  expect(screen.getByText('Suggestion')).toBeInTheDocument()
})

test('renders used documents badge', () => {
  render(<ConfidenceBadge usedDocuments />)
  expect(screen.getByText('Use of shared documents')).toBeInTheDocument()
})
