import { login, logout, getCurrentUser } from '../../lib/auth'

beforeEach(() => localStorage.clear())

test('login stores user and getCurrentUser returns it', () => {
  login('alice', 'password123')
  expect(getCurrentUser()).toEqual({ username: 'alice' })
})

test('logout clears user', () => {
  login('alice', 'password123')
  logout()
  expect(getCurrentUser()).toBeNull()
})

test('getCurrentUser returns null when not logged in', () => {
  expect(getCurrentUser()).toBeNull()
})
