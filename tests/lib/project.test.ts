import { createProject, getPhases } from '../../lib/project'

test('createProject returns project with id and name', () => {
  const p = createProject()
  expect(p.id).toBeTruthy()
  expect(p.name).toMatch(/^Project \d+$/)
  expect(p.phases.length).toBeGreaterThan(0)
})

test('createProject uses provided name', () => {
  const p = createProject('My App')
  expect(p.name).toBe('My App')
})

test('getPhases returns the initial phases starting with project-start and ending with project-plan', () => {
  const phases = getPhases()
  expect(phases[0].id).toBe('project-start')
  expect(phases[phases.length - 1].id).toBe('project-plan')
})
