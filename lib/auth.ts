export interface User { username: string }

const KEY = 'uxora:session'

export function login(username: string, _password: string): User {
  const user: User = { username }
  localStorage.setItem(KEY, JSON.stringify(user))
  return user
}

export function logout(): void {
  localStorage.removeItem(KEY)
}

export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try { return JSON.parse(raw) } catch { return null }
}
