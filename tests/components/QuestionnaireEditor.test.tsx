import { render, screen } from '@testing-library/react'
import QuestionnaireEditor from '../../components/QuestionnaireEditor'

test('renders editor textarea', () => {
  render(<QuestionnaireEditor />)
  expect(screen.getByPlaceholderText(/write your questionnaire/i)).toBeInTheDocument()
})
