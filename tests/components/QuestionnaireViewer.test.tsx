import { render, screen } from '@testing-library/react'
import QuestionnaireViewer from '../../components/QuestionnaireViewer'

const sample = { blocks: [{ id: 'b1', title: 'Block 1', questions: [{ id: 'q1', type: 'text', label: 'Q1' }] }] }

test('renders viewer inputs', () => {
  render(<QuestionnaireViewer questionnaire={sample as any} />)
  expect(screen.getByLabelText('Q1')).toBeInTheDocument()
})
