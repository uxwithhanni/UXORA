import { saveProject, listProjects } from '../lib/storage'

test('save and list project', async () => {
  const p = { id: 'test-p', name: 'Test', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), status: 'draft', questionnaire: { blocks: [] } }
  await saveProject(p as any)
  const list = await listProjects()
  expect(list.find(x => (x as any).id === 'test-p')).toBeDefined()
})
