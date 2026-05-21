# UXORA Full UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the complete UXORA multi-agent web application UI across all phases — Home, Introduction, Project Start, Kick Off, Project Plan, Understand, Define, Ideation, Design, Testing, Complete, and Library — based on the visual designs in `Designs Uxora/` and the spec in `UXORA.md`.

**Architecture:** Next.js (TypeScript) SPA with a persistent 3-column shell (left sidebar 240px, main chat content, right panel 200px). Each project phase is a page under `pages/[projectId]/[phase].tsx` that renders a chat-style conversation with action buttons. State is stored in IndexedDB via localforage. No backend for MVP; auth is stubbed with localStorage.

**Tech Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, localforage, react-hook-form, next/router

---

## File Map

**Layout / Shell**
- `components/AppShell.tsx` — 3-column shell (sidebar + main + right panel)
- `components/LeftNav.tsx` — logo, main menu, project phases tree
- `components/TopNav.tsx` — breadcrumb + share button
- `components/BottomInput.tsx` — text input, file drag-drop, send button, disclaimer
- `components/RightPanel.tsx` — 200px context panel (placeholder for now)

**Design Tokens**
- `styles/globals.css` — CSS variables for colors, spacing, typography (already exists, extend)

**Shared Components**
- `components/ChatMessage.tsx` — a single response block: heading + badge + body + action buttons
- `components/ConfidenceBadge.tsx` — Uncertainties detected / Possible uncertainties / Confident / Suggestion / Use of shared documents badges with tooltips
- `components/AdaptedBanner.tsx` — "Adapted to your previous inputs and results" full-width banner
- `components/ActionButtons.tsx` — row of action buttons shown at end of each response

**Pages**
- `pages/index.tsx` — Home: central prompt, Create Project button, max 3 recent projects (replace existing stub)
- `pages/introduction.tsx` — UXORA intro, skip option, choose Project Start or Kick Off
- `pages/[projectId]/project-start.tsx` — Project Start phase (replaces `pages/project-start/`)
- `pages/[projectId]/kick-off.tsx` — Kick Off phase
- `pages/[projectId]/project-plan.tsx` — Project Plan (generic or individual)
- `pages/[projectId]/understand.tsx` — Understand phase
- `pages/[projectId]/define.tsx` — Define phase
- `pages/[projectId]/ideation.tsx` — Ideation phase
- `pages/[projectId]/design.tsx` — Design phase
- `pages/[projectId]/testing.tsx` — Testing phase
- `pages/[projectId]/complete.tsx` — Complete development process
- `pages/library.tsx` — Library with keyword search, filters, file previews

**Auth (stub)**
- `pages/login.tsx` — Username + password login (stores session in localStorage)
- `components/AuthGuard.tsx` — Redirect to /login if no session

**Data / Lib**
- `types/project.ts` — extend with Phase, PhaseStatus, ChatEntry, LibraryItem
- `lib/storage.ts` — extend with savePhaseEntry, listPhaseEntries, saveLibraryItem, listLibraryItems
- `lib/auth.ts` — login(), logout(), getCurrentUser() using localStorage
- `lib/project.ts` — createProject(), getPhases(), completePhase(), getProjectById()

**Tests**
- `tests/components/AppShell.test.tsx`
- `tests/components/ChatMessage.test.tsx`
- `tests/components/ConfidenceBadge.test.tsx`
- `tests/lib/auth.test.ts`
- `tests/lib/project.test.ts`

---

## Task 1: Design Tokens and Global Styles

**Files:**
- Modify: `styles/globals.css`
- Modify: `tailwind.config.js`

- [ ] **Step 1: Add CSS variables to globals.css**

Replace the content of `styles/globals.css` with:

```css
@import "tailwindcss";

:root {
  --color-bg: #0f1117;
  --color-surface: #1a1d27;
  --color-surface-2: #22263a;
  --color-border: #2e3248;
  --color-text: #e8eaf0;
  --color-text-muted: #8b91a8;
  --color-accent: #6c63ff;
  --color-accent-hover: #7c74ff;
  --color-success: #22c55e;
  --color-warning: #f59e0b;
  --color-danger: #ef4444;
  --sidebar-width: 240px;
  --right-panel-width: 200px;
}

html, body, #__next {
  height: 100%;
  background-color: var(--color-bg);
  color: var(--color-text);
  font-family: 'Inter', system-ui, sans-serif;
  font-size: 16px;
}

* { box-sizing: border-box; }

/* Scrollbar styling */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: var(--color-surface); }
::-webkit-scrollbar-thumb { background: var(--color-border); border-radius: 3px; }
```

- [ ] **Step 2: Update tailwind.config.js to expose CSS variables as utilities**

Replace `tailwind.config.js` with:

```js
module.exports = {
  content: ["./pages/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        'surface-2': 'var(--color-surface-2)',
        border: 'var(--color-border)',
        text: 'var(--color-text)',
        muted: 'var(--color-text-muted)',
        accent: 'var(--color-accent)',
        'accent-hover': 'var(--color-accent-hover)',
      },
      width: {
        sidebar: 'var(--sidebar-width)',
        'right-panel': 'var(--right-panel-width)',
      }
    },
  },
  plugins: [],
}
```

- [ ] **Step 3: Commit**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA"
git add styles/globals.css tailwind.config.js
git commit -m "style: add design tokens and CSS variables for UXORA theme"
```

---

## Task 2: Extend Types and Storage

**Files:**
- Modify: `types/project.ts`
- Modify: `lib/storage.ts`
- Create: `lib/auth.ts`
- Create: `lib/project.ts`
- Create: `tests/lib/auth.test.ts`
- Create: `tests/lib/project.test.ts`

- [ ] **Step 1: Write failing test for auth lib**

Create `tests/lib/auth.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --testPathPattern=auth`
Expected: FAIL — `Cannot find module '../../lib/auth'`

- [ ] **Step 3: Create lib/auth.ts**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- --testPathPattern=auth`
Expected: PASS (3 tests)

- [ ] **Step 5: Write failing test for project lib**

Create `tests/lib/project.test.ts`:

```ts
import { createProject, getPhases } from '../../lib/project'

test('createProject returns project with default name and empty phases', () => {
  const p = createProject()
  expect(p.id).toBeTruthy()
  expect(p.name).toMatch(/^Project \d+$/)
  expect(p.phases).toHaveLength(0)
})

test('createProject uses provided name', () => {
  const p = createProject('My App')
  expect(p.name).toBe('My App')
})

test('getPhases returns ordered phase list', () => {
  const phases = getPhases()
  expect(phases[0].id).toBe('project-start')
  expect(phases[phases.length - 1].id).toBe('complete')
})
```

- [ ] **Step 6: Extend types/project.ts with new types**

Replace the contents of `types/project.ts` with:

```ts
export type QuestionType = 'text'|'textarea'|'select'|'multiselect'|'checkbox'|'scale'

export interface Question { id: string; type: QuestionType; label: string; options?: string[]; required?: boolean; help?: string }
export interface Block { id: string; title?: string; questions: Question[] }
export interface Questionnaire { blocks: Block[] }

export type PhaseId =
  | 'project-start'
  | 'kick-off'
  | 'project-plan'
  | 'understand'
  | 'define'
  | 'ideation'
  | 'design'
  | 'testing'
  | 'complete'

export type PhaseStatus = 'locked' | 'active' | 'done'

export interface Phase {
  id: PhaseId
  label: string
  status: PhaseStatus
}

export type ConfidenceLevel = 'low' | 'medium' | 'high'

export interface ChatEntry {
  id: string
  role: 'assistant' | 'user'
  heading?: string
  content: string
  confidence?: ConfidenceLevel
  isSuggestion?: boolean
  usedDocuments?: boolean
  isAdapted?: boolean
  actions?: string[]
  createdAt: string
}

export interface LibraryItem {
  id: string
  projectId: string
  projectName: string
  phaseId: PhaseId
  filename: string
  fileType: 'pdf' | 'png' | 'json'
  keywords: string[]
  createdAt: string
  url?: string
}

export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'active' | 'complete'
  questionnaire: Questionnaire
  phases: Phase[]
  currentPhase?: PhaseId
}
```

- [ ] **Step 7: Create lib/project.ts**

```ts
import type { Project, Phase, PhaseId } from '../types/project'

const PHASE_DEFS: Array<{ id: PhaseId; label: string }> = [
  { id: 'project-start', label: 'Project Start' },
  { id: 'kick-off',      label: 'Project Kick Off' },
  { id: 'project-plan',  label: 'Project Plan' },
  { id: 'understand',    label: 'Understand' },
  { id: 'define',        label: 'Define' },
  { id: 'ideation',      label: 'Ideation' },
  { id: 'design',        label: 'Design' },
  { id: 'testing',       label: 'Testing' },
  { id: 'complete',      label: 'Complete' },
]

let _counter = 1

export function getPhases(): Phase[] {
  return PHASE_DEFS.map((d, i) => ({ id: d.id, label: d.label, status: i === 0 ? 'active' : 'locked' }))
}

export function createProject(name?: string): Project {
  const id = `p-${Date.now()}`
  return {
    id,
    name: name || `Project ${_counter++}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'draft',
    questionnaire: { blocks: [] },
    phases: getPhases(),
    currentPhase: 'project-start',
  }
}
```

- [ ] **Step 8: Extend lib/storage.ts with phase entries and library items**

Replace `lib/storage.ts` with:

```ts
import localforage from 'localforage'
import type { Project, ChatEntry, LibraryItem, PhaseId } from '../types/project'

localforage.config({ name: 'uxora' })

// --- Projects ---
export async function saveProject(project: Project): Promise<void> {
  await localforage.setItem(`project:${project.id}`, project)
}
export async function getProject(id: string): Promise<Project | null> {
  return localforage.getItem<Project>(`project:${id}`)
}
export async function listProjects(): Promise<Project[]> {
  const keys = await localforage.keys()
  const projects: Project[] = []
  for (const k of keys) {
    if (k.startsWith('project:')) {
      const p = await localforage.getItem<Project>(k)
      if (p) projects.push(p)
    }
  }
  return projects
}

// --- Phase Chat Entries ---
export async function saveChatEntry(projectId: string, phaseId: PhaseId, entry: ChatEntry): Promise<void> {
  const key = `chat:${projectId}:${phaseId}`
  const existing: ChatEntry[] = (await localforage.getItem<ChatEntry[]>(key)) || []
  const idx = existing.findIndex(e => e.id === entry.id)
  if (idx >= 0) existing[idx] = entry
  else existing.push(entry)
  await localforage.setItem(key, existing)
}
export async function listChatEntries(projectId: string, phaseId: PhaseId): Promise<ChatEntry[]> {
  const key = `chat:${projectId}:${phaseId}`
  return (await localforage.getItem<ChatEntry[]>(key)) || []
}

// --- Library ---
export async function saveLibraryItem(item: LibraryItem): Promise<void> {
  await localforage.setItem(`lib:${item.id}`, item)
}
export async function listLibraryItems(): Promise<LibraryItem[]> {
  const keys = await localforage.keys()
  const items: LibraryItem[] = []
  for (const k of keys) {
    if (k.startsWith('lib:')) {
      const item = await localforage.getItem<LibraryItem>(k)
      if (item) items.push(item)
    }
  }
  return items
}
```

- [ ] **Step 9: Run project tests**

Run: `npm test -- --testPathPattern=project`
Expected: PASS (3 tests)

- [ ] **Step 10: Commit**

```bash
git add types/project.ts lib/auth.ts lib/project.ts lib/storage.ts tests/lib/
git commit -m "feat: extend types, storage, auth and project helpers"
```

---

## Task 3: Shared UI Components

**Files:**
- Create: `components/ConfidenceBadge.tsx`
- Create: `components/AdaptedBanner.tsx`
- Create: `components/ActionButtons.tsx`
- Create: `components/ChatMessage.tsx`
- Create: `tests/components/ChatMessage.test.tsx`
- Create: `tests/components/ConfidenceBadge.test.tsx`

- [ ] **Step 1: Write failing tests for ConfidenceBadge**

Create `tests/components/ConfidenceBadge.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --testPathPattern=ConfidenceBadge`
Expected: FAIL — `Cannot find module '../../components/ConfidenceBadge'`

- [ ] **Step 3: Create components/ConfidenceBadge.tsx**

```tsx
import React from 'react'
import type { ConfidenceLevel } from '../types/project'

interface Props {
  level?: ConfidenceLevel
  isSuggestion?: boolean
  usedDocuments?: boolean
}

type BadgeConfig = { label: string; color: string; tooltip: string }

function getBadge({ level, isSuggestion, usedDocuments }: Props): BadgeConfig {
  if (isSuggestion) return { label: 'Suggestion', color: 'bg-purple-600', tooltip: 'This is a suggested project plan' }
  if (usedDocuments) return { label: 'Use of shared documents', color: 'bg-blue-600', tooltip: 'Generated using your uploaded documents' }
  if (level === 'low') return { label: 'Uncertainties detected', color: 'bg-red-600', tooltip: 'Strong uncertainty whether the answer is correct. Provide more input' }
  if (level === 'medium') return { label: 'Possible uncertainties', color: 'bg-yellow-600', tooltip: 'Answer may possibly be incorrect. Provide more input to improve the answer' }
  return { label: 'Confident', color: 'bg-green-600', tooltip: 'Answer very likely correct' }
}

export default function ConfidenceBadge(props: Props) {
  const badge = getBadge(props)
  return (
    <span
      className={`relative inline-flex items-center px-2 py-0.5 rounded text-xs text-white font-medium ml-2 cursor-default group ${badge.color}`}
      title={badge.tooltip}
    >
      {badge.label}
      <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-50 hidden group-hover:block w-56 bg-gray-900 text-white text-xs rounded p-2 shadow-lg pointer-events-none">
        {badge.tooltip}
      </span>
    </span>
  )
}
```

- [ ] **Step 4: Run ConfidenceBadge tests**

Run: `npm test -- --testPathPattern=ConfidenceBadge`
Expected: PASS (5 tests)

- [ ] **Step 5: Create components/AdaptedBanner.tsx**

```tsx
import React from 'react'

export default function AdaptedBanner() {
  return (
    <div className="w-full bg-accent/10 border border-accent/30 text-accent text-sm px-4 py-2 rounded mb-3">
      Adapted to your previous inputs and results
    </div>
  )
}
```

- [ ] **Step 6: Create components/ActionButtons.tsx**

```tsx
import React from 'react'

interface Props {
  actions: string[]
  onAction: (action: string) => void
}

export default function ActionButtons({ actions, onAction }: Props) {
  if (!actions.length) return null
  return (
    <div className="flex flex-wrap gap-2 mt-4">
      {actions.map(action => (
        <button
          key={action}
          onClick={() => onAction(action)}
          className="px-3 py-1.5 bg-surface-2 border border-border text-sm text-text rounded hover:border-accent hover:text-accent transition-colors"
        >
          {action}
        </button>
      ))}
    </div>
  )
}
```

- [ ] **Step 7: Write failing test for ChatMessage**

Create `tests/components/ChatMessage.test.tsx`:

```tsx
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
```

- [ ] **Step 8: Create components/ChatMessage.tsx**

```tsx
import React from 'react'
import type { ChatEntry } from '../types/project'
import ConfidenceBadge from './ConfidenceBadge'
import AdaptedBanner from './AdaptedBanner'
import ActionButtons from './ActionButtons'

interface Props {
  entry: ChatEntry
  onAction: (action: string) => void
}

export default function ChatMessage({ entry, onAction }: Props) {
  const isAssistant = entry.role === 'assistant'

  return (
    <div className={`mb-6 ${isAssistant ? '' : 'flex justify-end'}`}>
      {isAssistant ? (
        <div className="w-full">
          {entry.isAdapted && <AdaptedBanner />}
          {entry.heading && (
            <div className="flex items-center mb-2">
              <h2 className="text-lg font-semibold text-text">{entry.heading}</h2>
              {entry.confidence && <ConfidenceBadge level={entry.confidence} />}
              {entry.isSuggestion && <ConfidenceBadge isSuggestion />}
              {entry.usedDocuments && <ConfidenceBadge usedDocuments />}
            </div>
          )}
          <div className="text-text/90 leading-relaxed whitespace-pre-wrap">{entry.content}</div>
          {entry.actions && entry.actions.length > 0 && (
            <ActionButtons actions={entry.actions} onAction={onAction} />
          )}
        </div>
      ) : (
        <div className="max-w-xl bg-surface-2 border border-border rounded-lg px-4 py-3 text-sm text-text">
          {entry.content}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 9: Run ChatMessage tests**

Run: `npm test -- --testPathPattern=ChatMessage`
Expected: PASS (3 tests)

- [ ] **Step 10: Commit**

```bash
git add components/ConfidenceBadge.tsx components/AdaptedBanner.tsx components/ActionButtons.tsx components/ChatMessage.tsx tests/components/
git commit -m "feat: add ChatMessage, ConfidenceBadge, AdaptedBanner, ActionButtons components"
```

---

## Task 4: App Shell Layout Components

**Files:**
- Create: `components/LeftNav.tsx`
- Create: `components/TopNav.tsx`
- Create: `components/BottomInput.tsx`
- Create: `components/RightPanel.tsx`
- Create: `components/AppShell.tsx`
- Create: `components/AuthGuard.tsx`
- Create: `tests/components/AppShell.test.tsx`

- [ ] **Step 1: Write failing AppShell test**

Create `tests/components/AppShell.test.tsx`:

```tsx
import React from 'react'
import { render, screen } from '@testing-library/react'
import AppShell from '../../components/AppShell'

// Mock router
jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/', query: {}, push: jest.fn() }) }))
// Mock auth so AuthGuard passes
jest.mock('../../lib/auth', () => ({ getCurrentUser: () => ({ username: 'alice' }) }))

test('renders children', () => {
  render(<AppShell><div>Hello World</div></AppShell>)
  expect(screen.getByText('Hello World')).toBeInTheDocument()
})

test('renders UXORA brand in sidebar', () => {
  render(<AppShell><div>x</div></AppShell>)
  expect(screen.getByText('UXORA')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- --testPathPattern=AppShell`
Expected: FAIL — `Cannot find module '../../components/AppShell'`

- [ ] **Step 3: Create components/LeftNav.tsx**

```tsx
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import type { Project } from '../types/project'
import { listProjects } from '../lib/storage'
import { logout } from '../lib/auth'

export default function LeftNav() {
  const router = useRouter()
  const { projectId } = router.query
  const [projects, setProjects] = useState<Project[]>([])
  const [openProjectId, setOpenProjectId] = useState<string | null>(null)

  useEffect(() => {
    listProjects().then(ps => setProjects(ps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
  }, [])

  useEffect(() => {
    if (typeof projectId === 'string') setOpenProjectId(projectId)
  }, [projectId])

  const openProject = projects.find(p => p.id === openProjectId)

  function handleLogout() {
    logout()
    router.push('/login')
  }

  return (
    <nav
      className="flex flex-col h-full border-r border-border bg-surface"
      style={{ width: 'var(--sidebar-width)', minWidth: 'var(--sidebar-width)' }}
    >
      {/* Logo */}
      <div className="px-5 py-5 border-b border-border">
        <span className="text-xl font-bold text-accent tracking-wide">UXORA</span>
      </div>

      {/* Main menu */}
      <div className="flex-1 overflow-y-auto py-4 px-3">
        <button
          onClick={() => router.push('/')}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text mb-1"
        >
          🏠 Overview
        </button>
        <button
          onClick={() => router.push('/')}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text mb-1"
        >
          + Create new project
        </button>
        <button
          onClick={() => router.push('/library')}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text mb-4"
        >
          📚 Library
        </button>

        {/* Projects list */}
        <div className="text-xs font-semibold text-muted uppercase tracking-wider px-3 mb-2">Projects</div>
        {projects.slice(0, 10).map(p => (
          <div key={p.id}>
            <button
              onClick={() => { setOpenProjectId(p.id === openProjectId ? null : p.id); router.push(`/${p.id}/project-start`) }}
              className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-text ${p.id === openProjectId ? 'bg-surface-2 text-accent' : ''}`}
            >
              {p.name}
            </button>

            {/* Phase tree for open project */}
            {p.id === openProjectId && openProject && (
              <div className="ml-4 mb-2">
                {openProject.phases.map(phase => (
                  <button
                    key={phase.id}
                    onClick={() => phase.status !== 'locked' && router.push(`/${p.id}/${phase.id}`)}
                    className={`w-full text-left px-3 py-1.5 text-xs rounded flex items-center gap-2
                      ${phase.status === 'locked' ? 'text-muted cursor-not-allowed' : 'hover:bg-surface-2 text-text'}
                      ${router.pathname.includes(phase.id) ? 'text-accent' : ''}`}
                  >
                    {phase.status === 'done' ? '✓' : phase.status === 'active' ? '●' : '○'}
                    {phase.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="border-t border-border px-3 py-3">
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-surface-2 text-muted"
        >
          Sign out
        </button>
      </div>
    </nav>
  )
}
```

- [ ] **Step 4: Create components/TopNav.tsx**

```tsx
import React from 'react'
import { useRouter } from 'next/router'

interface Crumb { label: string; href?: string }

interface Props {
  crumbs?: Crumb[]
}

export default function TopNav({ crumbs = [] }: Props) {
  const router = useRouter()

  return (
    <header className="h-14 border-b border-border bg-surface flex items-center justify-between px-6 shrink-0">
      <nav className="flex items-center gap-1 text-sm text-muted">
        <button onClick={() => router.push('/')} className="hover:text-text transition-colors">Home</button>
        {crumbs.map((c, i) => (
          <React.Fragment key={i}>
            <span className="mx-1">/</span>
            {c.href
              ? <button onClick={() => router.push(c.href!)} className="hover:text-text transition-colors">{c.label}</button>
              : <span className="text-text">{c.label}</span>
            }
          </React.Fragment>
        ))}
      </nav>
      <button className="px-3 py-1.5 text-sm border border-border rounded hover:border-accent hover:text-accent transition-colors">
        Share
      </button>
    </header>
  )
}
```

- [ ] **Step 5: Create components/BottomInput.tsx**

```tsx
import React, { useRef, useState } from 'react'

interface Props {
  onSend: (text: string, files: File[]) => void
  placeholder?: string
  disabled?: boolean
}

export default function BottomInput({ onSend, placeholder = 'Ask UXORA anything or upload a document…', disabled }: Props) {
  const [text, setText] = useState('')
  const [dragging, setDragging] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)

  function handleSend() {
    if (!text.trim() && files.length === 0) return
    onSend(text.trim(), files)
    setText('')
    setFiles([])
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    const dropped = Array.from(e.dataTransfer.files)
    setFiles(prev => [...prev, ...dropped])
  }

  return (
    <div className="border-t border-border bg-surface px-6 py-3 shrink-0">
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex items-end gap-3 border rounded-xl px-4 py-3 transition-colors ${dragging ? 'border-accent bg-accent/5' : 'border-border bg-surface-2'}`}
      >
        <div className="flex-1">
          {files.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {files.map((f, i) => (
                <span key={i} className="text-xs bg-surface border border-border px-2 py-0.5 rounded flex items-center gap-1">
                  📎 {f.name}
                  <button onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} className="text-muted hover:text-danger ml-1">×</button>
                </span>
              ))}
            </div>
          )}
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className="w-full bg-transparent resize-none outline-none text-sm text-text placeholder-muted"
            style={{ maxHeight: '120px', overflowY: 'auto' }}
            onInput={e => {
              const t = e.target as HTMLTextAreaElement
              t.style.height = 'auto'
              t.style.height = Math.min(t.scrollHeight, 120) + 'px'
            }}
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => fileRef.current?.click()}
            className="text-muted hover:text-accent transition-colors text-lg"
            title="Upload file"
          >
            📎
          </button>
          <input ref={fileRef} type="file" multiple className="hidden" onChange={e => setFiles(prev => [...prev, ...Array.from(e.target.files || [])])} />
          <button
            onClick={handleSend}
            disabled={disabled || (!text.trim() && files.length === 0)}
            className="px-4 py-1.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg disabled:opacity-40 transition-colors"
          >
            Send
          </button>
        </div>
      </div>
      <p className="text-xs text-muted text-center mt-2">UXORA is an AI and can make mistakes.</p>
    </div>
  )
}
```

- [ ] **Step 6: Create components/RightPanel.tsx**

```tsx
import React from 'react'

interface Props {
  children?: React.ReactNode
}

export default function RightPanel({ children }: Props) {
  return (
    <aside
      className="border-l border-border bg-surface h-full overflow-y-auto shrink-0"
      style={{ width: 'var(--right-panel-width)', minWidth: 'var(--right-panel-width)' }}
    >
      {children || (
        <div className="p-4 text-xs text-muted">
          <p className="font-semibold mb-2">Context</p>
          <p>Tips and relevant info will appear here.</p>
        </div>
      )}
    </aside>
  )
}
```

- [ ] **Step 7: Create components/AuthGuard.tsx**

```tsx
import React, { useEffect } from 'react'
import { useRouter } from 'next/router'
import { getCurrentUser } from '../lib/auth'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  useEffect(() => {
    if (!getCurrentUser()) router.replace('/login')
  }, [router])
  if (typeof window !== 'undefined' && !getCurrentUser()) return null
  return <>{children}</>
}
```

- [ ] **Step 8: Create components/AppShell.tsx**

```tsx
import React from 'react'
import LeftNav from './LeftNav'
import TopNav from './TopNav'
import RightPanel from './RightPanel'
import AuthGuard from './AuthGuard'

interface Props {
  children: React.ReactNode
  crumbs?: Array<{ label: string; href?: string }>
  rightPanel?: React.ReactNode
}

export default function AppShell({ children, crumbs, rightPanel }: Props) {
  return (
    <AuthGuard>
      <div className="flex h-screen overflow-hidden bg-bg">
        <LeftNav />
        <div className="flex flex-col flex-1 min-w-0">
          <TopNav crumbs={crumbs} />
          <div className="flex flex-1 min-h-0">
            {/* Left gutter 200px */}
            <div style={{ minWidth: '200px', maxWidth: '200px' }} className="shrink-0" />
            {/* Main content */}
            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
              {children}
            </main>
            <RightPanel>{rightPanel}</RightPanel>
          </div>
        </div>
      </div>
    </AuthGuard>
  )
}
```

- [ ] **Step 9: Run AppShell test**

Run: `npm test -- --testPathPattern=AppShell`
Expected: PASS (2 tests)

- [ ] **Step 10: Commit**

```bash
git add components/LeftNav.tsx components/TopNav.tsx components/BottomInput.tsx components/RightPanel.tsx components/AppShell.tsx components/AuthGuard.tsx tests/components/AppShell.test.tsx
git commit -m "feat: add AppShell, LeftNav, TopNav, BottomInput, RightPanel, AuthGuard"
```

---

## Task 5: Auth Pages

**Files:**
- Create: `pages/login.tsx`

- [ ] **Step 1: Create pages/login.tsx**

```tsx
import React, { useState } from 'react'
import { useRouter } from 'next/router'
import { login, getCurrentUser } from '../lib/auth'
import { useEffect } from 'react'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (getCurrentUser()) router.replace('/')
  }, [router])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim()) { setError('Username is required'); return }
    if (!password.trim()) { setError('Password is required'); return }
    login(username.trim(), password)
    router.replace('/')
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-accent">UXORA</h1>
          <p className="text-muted mt-2 text-sm">AI-powered design thinking coach</p>
        </div>
        <div className="bg-surface border border-border rounded-2xl p-8">
          <h2 className="text-lg font-semibold mb-6">Sign in</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-muted mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-text outline-none focus:border-accent"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-sm text-muted mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-surface-2 border border-border rounded-lg px-3 py-2 text-sm text-text outline-none focus:border-accent"
              />
            </div>
            {error && <p className="text-danger text-xs">{error}</p>}
            <button
              type="submit"
              className="w-full bg-accent hover:bg-accent-hover text-white font-medium py-2.5 rounded-lg transition-colors"
            >
              Sign in
            </button>
          </form>
          <p className="text-xs text-muted text-center mt-4">
            New to UXORA? Just enter a username and password to create an account.
          </p>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/login.tsx
git commit -m "feat: add login page"
```

---

## Task 6: Home Page

**Files:**
- Modify: `pages/index.tsx`

- [ ] **Step 1: Replace pages/index.tsx with full home page**

```tsx
import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import AuthGuard from '../components/AuthGuard'
import { createProject } from '../lib/project'
import { saveProject, listProjects } from '../lib/storage'
import { getCurrentUser } from '../lib/auth'
import type { Project } from '../types/project'

export default function HomePage() {
  const router = useRouter()
  const [prompt, setPrompt] = useState('')
  const [recentProjects, setRecentProjects] = useState<Project[]>([])
  const user = typeof window !== 'undefined' ? getCurrentUser() : null

  useEffect(() => {
    listProjects().then(ps =>
      setRecentProjects(ps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3))
    )
  }, [])

  async function handleNewProject() {
    const p = createProject(prompt.trim() || undefined)
    await saveProject(p)
    router.push('/introduction')
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleNewProject() }
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg flex flex-col">
        {/* Top bar */}
        <header className="flex items-center justify-between px-8 py-5 border-b border-border">
          <span className="text-xl font-bold text-accent">UXORA</span>
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/library')} className="text-sm text-muted hover:text-text transition-colors">Library</button>
            {user && <span className="text-sm text-muted">Hi, {user.username}</span>}
          </div>
        </header>

        {/* Hero */}
        <main className="flex-1 flex flex-col items-center justify-center px-6 -mt-16">
          <h1 className="text-4xl font-bold text-text mb-2 text-center">What are we building today?</h1>
          <p className="text-muted text-center mb-8 max-w-md">UXORA guides you step by step through the design thinking process toward a user-friendly product.</p>

          {/* Prompt input */}
          <div className="w-full max-w-xl">
            <div className="flex items-center bg-surface border border-border rounded-2xl px-5 py-4 gap-3 focus-within:border-accent transition-colors">
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe your product idea, or click New Project to start fresh…"
                rows={2}
                className="flex-1 bg-transparent resize-none outline-none text-sm text-text placeholder-muted"
              />
              <button
                onClick={handleNewProject}
                className="shrink-0 px-5 py-2 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-xl transition-colors"
              >
                New Project
              </button>
            </div>
          </div>

          {/* Recent projects */}
          {recentProjects.length > 0 && (
            <div className="w-full max-w-xl mt-10">
              <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">Recent projects</p>
              <div className="space-y-2">
                {recentProjects.map(p => (
                  <button
                    key={p.id}
                    onClick={() => router.push(`/${p.id}/${p.currentPhase || 'project-start'}`)}
                    className="w-full flex items-center justify-between bg-surface border border-border rounded-xl px-4 py-3 hover:border-accent transition-colors text-left group"
                  >
                    <div>
                      <p className="text-sm font-medium text-text group-hover:text-accent transition-colors">{p.name}</p>
                      <p className="text-xs text-muted mt-0.5">{new Date(p.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    </div>
                    <span className="text-muted text-lg">→</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/index.tsx
git commit -m "feat: build home page with prompt input and recent projects"
```

---

## Task 7: Introduction Page

**Files:**
- Create: `pages/introduction.tsx`

- [ ] **Step 1: Create pages/introduction.tsx**

```tsx
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../components/AppShell'
import { listProjects } from '../lib/storage'
import type { Project } from '../types/project'

export default function IntroductionPage() {
  const router = useRouter()
  const [project, setProject] = useState<Project | null>(null)

  useEffect(() => {
    listProjects().then(ps => {
      const latest = ps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
      if (latest) setProject(latest)
    })
  }, [])

  function goToPhase(phase: 'project-start' | 'kick-off') {
    if (project) router.push(`/${project.id}/${phase}`)
  }

  return (
    <AppShell crumbs={[{ label: 'Introduction' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8 max-w-2xl mx-auto w-full">
        <h1 className="text-2xl font-bold text-text mb-2">Welcome to UXORA</h1>
        <p className="text-muted text-sm mb-6">Your AI-powered design thinking coach</p>

        <div className="bg-surface border border-border rounded-2xl p-6 mb-6 space-y-4 text-sm text-text/90 leading-relaxed">
          <p>UXORA is a multi-agent AI system that guides you step by step through the entire product development process — from the first idea to a tested, user-friendly product.</p>
          <p>You will move through <strong className="text-text">8 phases</strong> based on the Design Thinking process: Project Start, Kick Off, Project Plan, Understand, Define, Ideation, Design, and Testing.</p>
          <p>At each step, UXORA explains what to do, recommends methods, generates templates and documents for you, and adapts everything to your specific project context.</p>
          <p>You can upload your own documents or provide input at any time to make the results even more tailored to your needs.</p>
        </div>

        <div className="space-y-3 mb-6">
          <p className="text-sm font-medium text-text">Where would you like to start?</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => goToPhase('project-start')}
              className="flex flex-col items-start bg-surface border border-border rounded-xl p-4 hover:border-accent transition-colors group text-left"
            >
              <span className="text-2xl mb-2">📋</span>
              <span className="font-semibold text-sm text-text group-hover:text-accent transition-colors">Project Start</span>
              <span className="text-xs text-muted mt-1">Answer questions to create an individual project plan</span>
            </button>
            <button
              onClick={() => goToPhase('kick-off')}
              className="flex flex-col items-start bg-surface border border-border rounded-xl p-4 hover:border-accent transition-colors group text-left"
            >
              <span className="text-2xl mb-2">🚀</span>
              <span className="font-semibold text-sm text-text group-hover:text-accent transition-colors">Project Kick Off</span>
              <span className="text-xs text-muted mt-1">Create a kickoff checklist and jump straight in</span>
            </button>
          </div>
        </div>

        <button
          onClick={() => project && router.push(`/${project.id}/project-start`)}
          className="text-sm text-muted hover:text-text transition-colors underline"
        >
          Skip introduction
        </button>
      </div>
    </AppShell>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/introduction.tsx
git commit -m "feat: add introduction page"
```

---

## Task 8: Phase Page Shell (reusable hook + layout)

**Files:**
- Create: `lib/usePhase.ts` — hook for loading project, phase chat, and sending messages
- Create: `components/PhaseLayout.tsx` — wraps AppShell + scroll area + BottomInput

- [ ] **Step 1: Create lib/usePhase.ts**

```ts
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import type { Project, ChatEntry, PhaseId } from '../types/project'
import { getProject, listChatEntries, saveChatEntry, saveProject } from './storage'

export function usePhase(phaseId: PhaseId) {
  const router = useRouter()
  const projectId = router.query.projectId as string
  const [project, setProject] = useState<Project | null>(null)
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!projectId) return
    Promise.all([getProject(projectId), listChatEntries(projectId, phaseId)]).then(([p, es]) => {
      setProject(p)
      setEntries(es)
      setLoading(false)
    })
  }, [projectId, phaseId])

  const addEntry = useCallback(async (entry: Omit<ChatEntry, 'id' | 'createdAt'>) => {
    if (!projectId) return
    const full: ChatEntry = { ...entry, id: `e-${Date.now()}-${Math.random().toString(36).slice(2)}`, createdAt: new Date().toISOString() }
    await saveChatEntry(projectId, phaseId, full)
    setEntries(prev => [...prev, full])
    return full
  }, [projectId, phaseId])

  const completePhase = useCallback(async (nextPhase?: PhaseId) => {
    if (!project) return
    const updated: Project = {
      ...project,
      updatedAt: new Date().toISOString(),
      phases: project.phases.map(ph =>
        ph.id === phaseId ? { ...ph, status: 'done' }
          : ph.id === nextPhase ? { ...ph, status: 'active' }
          : ph
      ),
      currentPhase: nextPhase || phaseId,
    }
    await saveProject(updated)
    setProject(updated)
    if (nextPhase) router.push(`/${projectId}/${nextPhase}`)
  }, [project, phaseId, projectId, router])

  return { project, entries, loading, addEntry, completePhase, projectId }
}
```

- [ ] **Step 2: Create components/PhaseLayout.tsx**

```tsx
import React, { useRef, useEffect } from 'react'
import AppShell from './AppShell'
import BottomInput from './BottomInput'
import type { PhaseId } from '../types/project'

interface Props {
  phaseId: PhaseId
  phaseLabel: string
  projectName?: string
  children: React.ReactNode
  onSend: (text: string, files: File[]) => void
  inputDisabled?: boolean
}

export default function PhaseLayout({ phaseId, phaseLabel, projectName, children, onSend, inputDisabled }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [children])

  const crumbs = [
    ...(projectName ? [{ label: projectName }] : []),
    { label: phaseLabel },
  ]

  return (
    <AppShell crumbs={crumbs}>
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-2xl mx-auto w-full">
          {children}
        </div>
      </div>
      <BottomInput onSend={onSend} disabled={inputDisabled} />
    </AppShell>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add lib/usePhase.ts components/PhaseLayout.tsx
git commit -m "feat: add usePhase hook and PhaseLayout component"
```

---

## Task 9: Project Start Phase Page

**Files:**
- Create: `pages/[projectId]/project-start.tsx`

- [ ] **Step 1: Create pages/[projectId]/project-start.tsx**

```tsx
import React, { useEffect, useState } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

type Step = 'welcome' | 'collect-info' | 'generic-plan' | 'done'

export default function ProjectStartPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('project-start')
  const [step, setStep] = useState<Step>('welcome')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Project Start',
        confidence: 'low',
        content: `Welcome! This is where we lay the foundation for your project.\n\nYou have two options to get started:\n\n• **Collect Information** — Answer a series of questions so UXORA can create a personalised project plan tailored to your specific context.\n\n• **Create Generic Project Plan** — Skip the questionnaire and get the classic 5-stage Design Thinking process immediately.`,
        actions: ['Collect Information', 'Create Generic Project Plan'],
      })
      setStep('welcome')
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Collect Information') {
      setStep('collect-info')
      await addEntry({
        role: 'assistant',
        heading: 'Collect Information',
        confidence: 'low',
        content: `Great choice! Answering a few questions will help UXORA build a project plan that truly fits your needs.\n\nBefore we start: what is the name of your project?`,
        actions: [],
      })
    } else if (action === 'Create Generic Project Plan') {
      setStep('generic-plan')
      await addEntry({
        role: 'assistant',
        heading: 'Generic Project Plan',
        confidence: 'high',
        isSuggestion: true,
        content: `Here is your generic Design Thinking project plan:\n\n1. **Understand** — Research your users and usage context\n2. **Define** — Create personas, user journeys, and problem statements\n3. **Ideation** — Generate and cluster ideas\n4. **Design** — Create concepts and design proposals\n5. **Testing** — Build prototypes and run usability tests\n\nEach phase builds on the previous one. You can skip phases or revisit them at any time.`,
        actions: ['Start Project Plan', 'Go to Project Kick Off'],
      })
    } else if (action === 'Start Project Plan') {
      await completePhase('project-plan')
    } else if (action === 'Go to Project Kick Off') {
      await completePhase('kick-off')
    } else if (action === 'Complete Phase') {
      await completePhase('project-plan')
    } else if (action === 'Save & Go to Kick Off') {
      await completePhase('kick-off')
    } else {
      // User typed a free-form message — acknowledge and continue
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you for sharing that. To move forward, would you like to continue with the questionnaire or jump to a different step?`,
        actions: ['Continue Questionnaire', 'Complete Phase', 'Save & Go to Kick Off'],
      })
    }
  }

  async function handleSend(text: string) {
    if (!text) return
    await handleAction(text)
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="project-start"
      phaseLabel="Project Start"
      projectName={project?.name}
      onSend={(text) => handleSend(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/[projectId]/project-start.tsx
git commit -m "feat: add Project Start phase page"
```

---

## Task 10: Project Kick Off Phase Page

**Files:**
- Create: `pages/[projectId]/kick-off.tsx`

- [ ] **Step 1: Create pages/[projectId]/kick-off.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function KickOffPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('kick-off')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Project Kick Off',
        confidence: 'low',
        content: `Welcome to the Project Kick Off phase!\n\nThis phase helps you and your team align on project goals, target group, and framework conditions before diving into the Design Thinking process.\n\nHow would you like to proceed?`,
        actions: ['Create Checklist', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Create Checklist') {
      await addEntry({
        role: 'assistant',
        heading: 'Kick Off Checklist',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here is your Kick Off checklist:\n\n**Project Goals**\n☐ Define the main goal of the project\n☐ Identify measurable success criteria\n☐ Agree on project scope (in-scope / out-of-scope)\n\n**Target Group**\n☐ Who are the primary users?\n☐ What are their key characteristics?\n☐ What problems are we solving for them?\n\n**Product Description**\n☐ What is the product or service?\n☐ What makes it different from existing solutions?\n\n**Framework Conditions**\n☐ What is the timeline and key milestones?\n☐ Who is in the team and what are their roles?\n☐ What is the budget?\n\n**Procedure & Organisation**\n☐ Which methods and tools will be used?\n☐ How will decisions be made?\n☐ How will progress be tracked?`,
        actions: ['Download as PDF', 'Customise Checklist', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await completePhase('project-start')
    } else if (action === 'Download as PDF') {
      await addEntry({
        role: 'assistant',
        heading: 'Download Ready',
        confidence: 'high',
        content: `Your checklist is ready. In the full version, this would generate a downloadable PDF. For now, you can use your browser's print function (Ctrl/Cmd + P) to save this page as a PDF.`,
        actions: ['Customise Checklist', 'Complete Phase'],
      })
    } else if (action === 'Customise Checklist') {
      await addEntry({
        role: 'assistant',
        heading: 'Customise Your Checklist',
        confidence: 'medium',
        content: `Tell me what you'd like to change or add to the checklist. You can type your requirements below and I'll update the checklist for you.`,
        actions: ['Complete Phase'],
      })
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you for the input. What would you like to do next?`,
        actions: ['Create Checklist', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="kick-off"
      phaseLabel="Project Kick Off"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/[projectId]/kick-off.tsx
git commit -m "feat: add Project Kick Off phase page"
```

---

## Task 11: Project Plan Phase Page

**Files:**
- Create: `pages/[projectId]/project-plan.tsx`

- [ ] **Step 1: Create pages/[projectId]/project-plan.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function ProjectPlanPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('project-plan')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Project Plan',
        confidence: 'medium',
        isSuggestion: true,
        isAdapted: true,
        content: `Based on your inputs, here is your personalised project plan:\n\n**Project Goals**\nDevelop a user-friendly product using a structured Design Thinking approach, validated through user research and iterative testing.\n\n**Duration**\nApprox. 6–10 weeks depending on scope and team size.\n\n**Recommended Methods**\n• Contextual interviews (Understand)\n• Empathy mapping and persona creation (Define)\n• Brainwriting and SCAMPER (Ideation)\n• Concept sheets and wireframes (Design)\n• Usability testing with think-aloud protocol (Testing)\n\n**Phase Overview**\n1. Understand — 1–2 weeks\n2. Define — 1 week\n3. Ideation — 1 week\n4. Design — 1–2 weeks\n5. Testing — 1–2 weeks\n\n**Hints**\n⚠ Make sure to involve real users early. Assumptions without validation are the leading cause of product failure.`,
        actions: ['Start Understand Phase', 'Plan Project Kick Off', 'Download Plan'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })
    if (action === 'Start Understand Phase') {
      await completePhase('understand')
    } else if (action === 'Plan Project Kick Off') {
      await completePhase('kick-off')
    } else if (action === 'Download Plan') {
      await addEntry({
        role: 'assistant',
        heading: 'Download Ready',
        confidence: 'high',
        content: `Your project plan is ready for download. In the full version, this would generate a formatted PDF. Use Ctrl/Cmd + P to print this page as a PDF for now.`,
        actions: ['Start Understand Phase', 'Plan Project Kick Off'],
      })
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to do next?`,
        actions: ['Start Understand Phase', 'Plan Project Kick Off', 'Download Plan'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="project-plan"
      phaseLabel="Project Plan"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/[projectId]/project-plan.tsx
git commit -m "feat: add Project Plan phase page"
```

---

## Task 12: Understand Phase Page

**Files:**
- Create: `pages/[projectId]/understand.tsx`

- [ ] **Step 1: Create pages/[projectId]/understand.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function UnderstandPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('understand')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Understand',
        confidence: 'low',
        isAdapted: true,
        content: `In the Understand phase, you will research your users and their context in depth.\n\nThe goal is to develop a genuine understanding of who you are designing for — their needs, problems, and behaviours — before jumping to solutions.\n\nHow would you like to proceed?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Understand Users') {
      await addEntry({
        role: 'assistant',
        heading: 'Understand Users',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended methods for your project:**\n\n• **Contextual Interviews** — Observe and interview users in their natural environment\n• **Diary Studies** — Ask users to document their experiences over time\n• **Survey / Questionnaire** — Gather quantitative data from a larger group\n\nWould you like to explore these methods in more detail, or jump straight to creating user interview questions?`,
        actions: ['Explain Contextual Interviews', 'Create User Interviews', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Create User Interviews' || action === 'Create User Interviews →') {
      await addEntry({
        role: 'assistant',
        heading: 'User Interview Questionnaire',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here is a generated user interview questionnaire for your project:\n\n**Context & Background**\n1. Can you walk me through a typical day in your work/life?\n2. How long have you been doing [relevant activity]?\n\n**Current Challenges & Pain Points**\n3. What are the biggest frustrations you face with [topic]?\n4. When did you last encounter this problem? What happened?\n\n**Workflows & Decision-Making**\n5. How do you currently handle [task]? Walk me through it step by step.\n6. Who else is involved in this process?\n\n**Wishes, Needs & Expectations**\n7. What would your ideal solution look like?\n8. What is the most important thing a solution must do for you?\n\n**Closing**\n9. Is there anything else you'd like to share that we haven't covered?\n10. Do you know anyone else we should talk to?`,
        actions: ['Download as PDF', 'Customise Questionnaire', 'Moderate User Interview', 'Understand Usage Context', 'Complete Phase'],
      })
    } else if (action === 'Understand Usage Context') {
      await addEntry({
        role: 'assistant',
        heading: 'Understand Usage Context',
        confidence: 'medium',
        isAdapted: true,
        content: `Understanding the usage context means researching the environment, situation, and circumstances in which your product will be used.\n\n**Recommended methods:**\n• **Contextual observation** — observe users in their natural environment\n• **Competitor analysis** — understand what already exists\n• **Market research** — understand trends and user expectations\n\nWould you like to start with research?`,
        actions: ['Start Research', 'Explain Methods', 'Complete Phase'],
      })
    } else if (action === 'Start Research') {
      await addEntry({
        role: 'assistant',
        heading: 'Research',
        confidence: 'medium',
        isAdapted: true,
        content: `I've prepared an initial research summary based on your project context:\n\n**Key Trends**\n• Users increasingly expect personalised, step-by-step guidance in complex workflows\n• AI-assisted tools reduce cognitive load for non-experts\n• PDF export and offline access are highly valued in professional tools\n\n**Competitive Landscape**\nNo direct AI design thinking coach currently on the market. Adjacent products include Miro (collaboration), Notion (documentation), and various UX bootcamp platforms.\n\nTip: Upload any research documents you already have — UXORA will incorporate them into the analysis.`,
        actions: ['Generate Competitive Analysis', 'Download Research', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Phase Complete ✓',
        confidence: 'high',
        content: `Excellent work completing the Understand phase! Here is a summary of what was covered:\n\n• User interview questionnaire created\n• Usage context research completed\n• Competitive landscape analysed\n\nYou're now ready to move on to the Define phase, where you'll synthesise your findings into personas, user journeys, and problem statements.`,
        actions: ['Start Define Phase'],
      })
    } else if (action === 'Start Define Phase') {
      await completePhase('define')
    } else if (action === 'Download as PDF') {
      await addEntry({
        role: 'assistant',
        heading: 'Download Ready',
        confidence: 'high',
        content: `Your document is ready. Use Ctrl/Cmd + P to save this page as a PDF, or the full version will provide a direct download button.`,
        actions: ['Moderate User Interview', 'Understand Usage Context', 'Complete Phase'],
      })
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you for that input. What would you like to do next?`,
        actions: ['Understand Users', 'Understand Usage Context', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout
      phaseId="understand"
      phaseLabel="Understand"
      projectName={project?.name}
      onSend={(text) => handleAction(text)}
    >
      {entries.map(e => (
        <ChatMessage key={e.id} entry={e} onAction={handleAction} />
      ))}
    </PhaseLayout>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/[projectId]/understand.tsx
git commit -m "feat: add Understand phase page"
```

---

## Task 13: Define, Ideation, Design, Testing, Complete Phase Pages

**Files:**
- Create: `pages/[projectId]/define.tsx`
- Create: `pages/[projectId]/ideation.tsx`
- Create: `pages/[projectId]/design.tsx`
- Create: `pages/[projectId]/testing.tsx`
- Create: `pages/[projectId]/complete.tsx`

- [ ] **Step 1: Create pages/[projectId]/define.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function DefinePage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('define')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Define',
        confidence: 'medium',
        isAdapted: true,
        content: `In the Define phase, you synthesise your research into clear, actionable insights.\n\nYou will create tools like personas and user journeys to represent your users, and formulate a precise problem statement that will guide your ideation.\n\nWhat would you like to work on?`,
        actions: ['Create Persona Template', 'Create User Journey Template', 'Create Customer Journey Map', 'Generate User Stories', 'Generate Problem Statement', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Create Persona Template') {
      await addEntry({
        role: 'assistant',
        heading: 'Persona Template',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here is your persona template:\n\n**Name & Photo**\n[Name] — [Role / Archetype]\n\n**Demographics**\n• Age: \n• Occupation: \n• Location: \n• Tech savviness: ☐ Low ☐ Medium ☐ High\n\n**Goals**\n• Primary goal: \n• Secondary goal: \n\n**Pain Points**\n• \n• \n\n**Motivations**\n• \n\n**Quote**\n"[A representative quote from your research]"\n\nTip: Upload interview notes and UXORA will fill in this template based on your research.`,
        actions: ['Fill Based on Research', 'Download Template as PDF', 'Create User Journey Template', 'Generate Problem Statement', 'Complete Phase'],
      })
    } else if (action === 'Generate Problem Statement') {
      await addEntry({
        role: 'assistant',
        heading: 'Problem Statement',
        confidence: 'medium',
        isSuggestion: true,
        content: `Based on your research, here is a generated problem statement:\n\n**How Might We…**\n"How might we help non-technical professionals navigate the design process systematically so that they can develop user-centred products without needing prior UX expertise?"\n\nThis is a suggestion — feel free to refine it by typing your own version below, or provide more context and I'll regenerate.`,
        actions: ['Regenerate Problem Statement', 'Download as PDF', 'Generate User Stories', 'Complete Phase'],
      })
    } else if (action === 'Generate User Stories') {
      await addEntry({
        role: 'assistant',
        heading: 'User Stories',
        confidence: 'medium',
        isSuggestion: true,
        content: `Here are generated user stories for your project:\n\n• As a **product manager**, I want to follow a structured design process so that I can be confident the final product meets user needs.\n• As a **startup founder**, I want AI guidance at each step so that I don't need to hire a UX consultant.\n• As a **design student**, I want downloadable templates so that I can use them in my coursework.\n• As a **team lead**, I want to track which phases are complete so that I can report progress to stakeholders.`,
        actions: ['Regenerate User Stories', 'Download as PDF', 'Generate Problem Statement', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Define Phase Complete ✓',
        confidence: 'high',
        content: `Great work! The Define phase is complete. Here's a summary:\n\n• Persona template created\n• User journey documented\n• Problem statement formulated\n• User stories generated\n\nNext up: Ideation — where you'll generate creative solutions to the problem you've defined.`,
        actions: ['Start Ideation Phase'],
      })
    } else if (action === 'Start Ideation Phase') {
      await completePhase('ideation')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to work on next?`,
        actions: ['Create Persona Template', 'Create User Journey Template', 'Generate User Stories', 'Generate Problem Statement', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="define" phaseLabel="Define" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
```

- [ ] **Step 2: Create pages/[projectId]/ideation.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function IdeationPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('ideation')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Ideation',
        confidence: 'medium',
        isAdapted: true,
        content: `Welcome to Ideation! 💡\n\nThis is where creativity takes over. The goal is to generate as many ideas as possible — quantity over quality at this stage. You'll cluster and evaluate them afterwards.\n\nTip: Upload any sketches, sticky notes, or workshop outputs you already have to feed them into the process.\n\nHow would you like to start?`,
        actions: ['Plan Workshop', 'Generate Ideas', 'Cluster & Evaluate Ideas', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Plan Workshop') {
      await addEntry({
        role: 'assistant',
        heading: 'Plan Ideation Workshop',
        confidence: 'medium',
        isAdapted: true,
        content: `**Workshop Planning Guide**\n\n**Participants:** 4–8 people (mix of roles: designers, developers, stakeholders, potential users)\n\n**Duration:** 2–3 hours\n\n**Suggested Agenda:**\n1. Warm-up exercise (15 min)\n2. Problem statement recap (10 min)\n3. Individual idea generation — Brainwriting (20 min)\n4. Share & explain ideas (15 min)\n5. Clustering ideas by theme (20 min)\n6. Dot voting to prioritise (15 min)\n7. Top ideas discussion (25 min)\n\n**Materials:** Sticky notes, markers, whiteboard or Miro board`,
        actions: ['Generate Ideas', 'Cluster & Evaluate Ideas', 'Complete Phase'],
      })
    } else if (action === 'Generate Ideas') {
      await addEntry({
        role: 'assistant',
        heading: 'Generate Ideas',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended ideation methods for your project:**\n\n• **Brainwriting** — Each person writes ideas silently, then passes the sheet for others to build on\n• **SCAMPER** — Substitute, Combine, Adapt, Modify, Put to other uses, Eliminate, Reverse\n• **How Might We** — Reframe problems as opportunities using "How might we…" questions\n• **Crazy 8s** — Sketch 8 ideas in 8 minutes to push beyond the obvious\n\nWould you like me to explain any of these methods in detail?`,
        actions: ['Explain Brainwriting', 'Explain SCAMPER', 'Cluster & Evaluate Ideas', 'Plan Workshop', 'Complete Phase'],
      })
    } else if (action === 'Cluster & Evaluate Ideas') {
      await addEntry({
        role: 'assistant',
        heading: 'Cluster & Evaluate Ideas',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended clustering & evaluation methods:**\n\n• **Affinity Mapping** — Group ideas by theme to see patterns emerge\n• **Dot Voting** — Team members place dots on their favourite ideas to prioritise\n• **Impact / Effort Matrix** — Plot ideas on a 2x2 grid to identify quick wins vs. big bets\n• **COCD Box** — Sort ideas into "Now", "Wow", and "How" categories\n\nTip: Share your idea list or photos from your workshop and UXORA will help you cluster them.`,
        actions: ['Complete Phase', 'Generate Ideas', 'Plan Workshop'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Ideation Phase Complete ✓',
        confidence: 'high',
        content: `The Ideation phase is done. Before you move on, would you like to share any documents or notes for the Design phase? This helps UXORA tailor the next steps to your specific ideas.\n\nYou can drag & drop files into the input field below.`,
        actions: ['Start Design Phase', 'Skip'],
      })
    } else if (action === 'Start Design Phase' || action === 'Skip') {
      await completePhase('design')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Got it. What would you like to do next?`,
        actions: ['Plan Workshop', 'Generate Ideas', 'Cluster & Evaluate Ideas', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="ideation" phaseLabel="Ideation" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
```

- [ ] **Step 3: Create pages/[projectId]/design.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function DesignPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('design')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Design',
        confidence: 'medium',
        isAdapted: true,
        content: `In the Design phase, you'll turn your best ideas into concrete concepts and visual proposals.\n\nYou'll create a concept sheet, define features, and generate or get design proposals — all tailored to your product idea.\n\nWhat would you like to start with?`,
        actions: ['Describe Product Idea', 'Define Features', 'Generate Designs', 'Get Design Proposals', 'Create Inspiration List', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Describe Product Idea') {
      await addEntry({
        role: 'assistant',
        heading: 'Concept Sheet',
        confidence: 'medium',
        isSuggestion: true,
        content: `Let me ask you a few questions to create your concept sheet. Answer as many as you can:\n\n1. What is the core value proposition of your product in one sentence?\n2. Who is the primary user?\n3. What is the main task the product must support?\n4. What differentiates it from existing solutions?\n5. What is the expected main interaction (web app, mobile, voice, etc.)?\n\nType your answers below and I'll generate your concept sheet.`,
        actions: ['Skip to Define Features'],
      })
    } else if (action === 'Get Design Proposals') {
      await addEntry({
        role: 'assistant',
        heading: 'Design Proposals',
        confidence: 'medium',
        isSuggestion: true,
        content: `⚠️ These are general design ideas — not final designs. Use them as inspiration only.\n\n**Proposal 1: Dashboard-first layout**\nCentral dashboard showing all project phases with progress indicators. Clean, data-forward design.\n\n**Proposal 2: Chat-first interface**\nConversational interface where the AI guides the user step by step. Minimal chrome, focus on content.\n\n**Proposal 3: Wizard flow**\nStep-by-step wizard that walks users through each phase with no navigation required.\n\nWhich direction resonates most with your vision?`,
        actions: ['Generate Designs', 'Create Inspiration List', 'Complete Phase'],
      })
    } else if (action === 'Create Inspiration List') {
      await addEntry({
        role: 'assistant',
        heading: 'Inspiration Sources',
        confidence: 'medium',
        isAdapted: true,
        content: `Here are curated inspiration sources for your product:\n\n**Design Systems & Patterns**\n• material.io — Google Material Design\n• atlassian.design — Atlassian Design System\n• carbondesignsystem.com — IBM Carbon\n\n**UI Inspiration**\n• dribbble.com — Search "AI dashboard" or "onboarding flow"\n• mobbin.com — Real app screenshots\n• land-book.com — Landing pages\n\n**Competitors & Adjacent Products**\n• miro.com — Collaboration and workshops\n• notion.so — Structured documentation\n• nngroup.com — UX research best practices`,
        actions: ['Generate Designs', 'Get Design Proposals', 'Complete Phase'],
      })
    } else if (action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Design Phase Complete ✓',
        confidence: 'high',
        content: `The Design phase is complete. Share any concept documents or wireframes you've created — they'll help UXORA tailor the Testing phase for your specific design.\n\nNext up: Testing — where you'll validate your designs with real users.`,
        actions: ['Start Testing Phase', 'Skip'],
      })
    } else if (action === 'Start Testing Phase' || action === 'Skip') {
      await completePhase('testing')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to do next in the Design phase?`,
        actions: ['Describe Product Idea', 'Define Features', 'Generate Designs', 'Get Design Proposals', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="design" phaseLabel="Design" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
```

- [ ] **Step 4: Create pages/[projectId]/testing.tsx**

```tsx
import React, { useEffect } from 'react'
import PhaseLayout from '../../components/PhaseLayout'
import ChatMessage from '../../components/ChatMessage'
import { usePhase } from '../../lib/usePhase'

export default function TestingPage() {
  const { project, entries, loading, addEntry, completePhase } = usePhase('testing')

  useEffect(() => {
    if (!loading && entries.length === 0) {
      addEntry({
        role: 'assistant',
        heading: 'Testing',
        confidence: 'medium',
        isAdapted: true,
        content: `Welcome to the Testing phase! 🧪\n\nHere you will validate your design with real users through usability testing. The goal is to find problems early — before expensive development — and gather evidence that your design actually works.\n\nHow would you like to begin?`,
        actions: ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase'],
      })
    }
  }, [loading, entries.length])

  async function handleAction(action: string) {
    await addEntry({ role: 'user', content: action })

    if (action === 'Create Prototype') {
      await addEntry({
        role: 'assistant',
        heading: 'Create Prototype',
        confidence: 'medium',
        isAdapted: true,
        content: `**Recommended prototyping tools for your project:**\n\n• **Figma** (figma.com) — Industry standard for interactive UI prototypes\n• **Marvel** (marvelapp.com) — Quick prototypes from static images\n• **InVision** (invisionapp.com) — Linking screens into clickable flows\n• **Paper prototyping** — Fastest way to test concepts before going digital\n\nStart with the fidelity that matches your current stage: paper sketches → wireframes → interactive mockup.`,
        actions: ['Prepare Usability Testing', 'Moderate Usability Testing', 'Evaluate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Prepare Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: 'Prepare Usability Testing',
        confidence: 'medium',
        isAdapted: true,
        content: `**Preparation steps:**\n\n1. Define your test goals — what specific questions do you want answered?\n2. Recruit 5–8 participants matching your target group\n3. Prepare a test script with tasks for participants to complete\n4. Choose your method: moderated vs. unmoderated, in-person vs. remote\n5. Pilot test with one person before the main sessions\n\nWhat would you like to do next?`,
        actions: ['Select Standardised Questionnaire', 'Generate Questionnaire', 'Moderate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Generate Questionnaire') {
      await addEntry({
        role: 'assistant',
        heading: 'Generated Usability Test Questionnaire',
        confidence: 'medium',
        isSuggestion: true,
        content: `**Pre-test questions:**\n1. How often do you use [product type]?\n2. What tools do you currently use for [task]?\n\n**Task 1:** Please [complete core task]. Think aloud as you do this.\n**Task 2:** Please [find specific feature]. Tell us what you expect to happen.\n**Task 3:** Please [complete secondary task].\n\n**Post-test questions (SUS scale):**\nRate 1–5 (Strongly Disagree → Strongly Agree):\n1. I think I would like to use this system frequently.\n2. I found the system unnecessarily complex.\n3. I thought the system was easy to use.\n4. I think I would need support to use this system.\n5. I found the various functions in this system well integrated.\n\n**Open questions:**\n• What did you like most?\n• What was most confusing?\n• What would you change?`,
        actions: ['Download as PDF', 'Moderate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Moderate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: 'Moderate Usability Testing',
        confidence: 'high',
        content: `**Tips for moderation:**\n\n• Remind participants: "We are testing the product, not you — there are no wrong answers"\n• Ask participants to think aloud throughout the session\n• Do NOT help participants when they are stuck — observe and note the problem\n• Take notes on: what users say, what they do, where they hesitate or get confused\n• Record the session if possible (with consent)\n• Keep sessions to 30–60 minutes`,
        actions: ['Evaluate Usability Testing', 'Complete Phase'],
      })
    } else if (action === 'Evaluate Usability Testing') {
      await addEntry({
        role: 'assistant',
        heading: 'Evaluate Usability Testing',
        confidence: 'medium',
        isAdapted: true,
        content: `**Evaluation approach:**\n\n1. **Compile findings** — Collect all notes and highlight recurring issues\n2. **Severity rating** — Rate each issue: Critical (blocks use) / Serious (causes significant struggle) / Minor (causes minor annoyance)\n3. **Affinity mapping** — Cluster findings by theme\n4. **Prioritise fixes** — Address critical and serious issues before the next iteration\n\nTip: Upload your test notes or recordings summary and UXORA will help you identify the most important patterns.`,
        actions: ['Complete Development Process'],
      })
    } else if (action === 'Complete Development Process' || action === 'Complete Phase') {
      await addEntry({
        role: 'assistant',
        heading: 'Testing Phase Complete ✓',
        confidence: 'high',
        content: `Fantastic — you've completed the Testing phase! This marks the end of your Design Thinking cycle.\n\nYou now have:\n• A validated prototype\n• Usability test results\n• A prioritised list of improvements\n\nReady to complete the development process?`,
        actions: ['Complete Development Process'],
      })
    } else if (action === 'Complete Development Process') {
      await completePhase('complete')
    } else {
      await addEntry({
        role: 'assistant',
        heading: 'Noted',
        confidence: 'medium',
        content: `Thank you. What would you like to do next in the Testing phase?`,
        actions: ['Create Prototype', 'Prepare Usability Testing', 'Complete Phase'],
      })
    }
  }

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <PhaseLayout phaseId="testing" phaseLabel="Testing" projectName={project?.name} onSend={(text) => handleAction(text)}>
      {entries.map(e => <ChatMessage key={e.id} entry={e} onAction={handleAction} />)}
    </PhaseLayout>
  )
}
```

- [ ] **Step 5: Create pages/[projectId]/complete.tsx**

```tsx
import React, { useEffect } from 'react'
import { useRouter } from 'next/router'
import AppShell from '../../components/AppShell'
import { usePhase } from '../../lib/usePhase'

export default function CompletePage() {
  const { project, loading, completePhase } = usePhase('complete')
  const router = useRouter()

  useEffect(() => {
    if (!loading && project) {
      // Mark all phases done
      completePhase(undefined)
    }
  }, [loading])

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center text-muted text-sm">Loading…</div>

  return (
    <AppShell crumbs={[{ label: project?.name || 'Project' }, { label: 'Complete' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-12 max-w-2xl mx-auto w-full">
        <div className="text-center mb-10">
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="text-3xl font-bold text-text mb-2">Development Process Complete!</h1>
          <p className="text-muted">Congratulations on completing the full Design Thinking cycle.</p>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 mb-6">
          <h2 className="font-semibold text-text mb-4">What you accomplished</h2>
          <div className="space-y-3">
            {[
              { phase: 'Project Start', summary: 'Defined the project scope and collected key information' },
              { phase: 'Kick Off', summary: 'Aligned team on goals, target group, and framework conditions' },
              { phase: 'Project Plan', summary: 'Created a tailored development roadmap' },
              { phase: 'Understand', summary: 'Researched users, conducted interviews, and analysed the usage context' },
              { phase: 'Define', summary: 'Created personas, user journeys, and a problem statement' },
              { phase: 'Ideation', summary: 'Generated, clustered, and prioritised creative ideas' },
              { phase: 'Design', summary: 'Developed a concept and created design proposals' },
              { phase: 'Testing', summary: 'Validated the design through usability testing and evaluated results' },
            ].map(({ phase, summary }) => (
              <div key={phase} className="flex items-start gap-3">
                <span className="text-green-500 mt-0.5 shrink-0">✓</span>
                <div>
                  <span className="font-medium text-sm text-text">{phase}</span>
                  <p className="text-xs text-muted">{summary}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => router.push('/')}
            className="flex-1 bg-accent hover:bg-accent-hover text-white font-medium py-3 rounded-xl transition-colors"
          >
            Start a New Project
          </button>
          <button
            onClick={() => router.push('/library')}
            className="flex-1 bg-surface border border-border hover:border-accent text-text font-medium py-3 rounded-xl transition-colors"
          >
            View Library
          </button>
        </div>
      </div>
    </AppShell>
  )
}
```

- [ ] **Step 6: Commit all phase pages**

```bash
git add pages/[projectId]/define.tsx pages/[projectId]/ideation.tsx pages/[projectId]/design.tsx pages/[projectId]/testing.tsx pages/[projectId]/complete.tsx
git commit -m "feat: add Define, Ideation, Design, Testing, and Complete phase pages"
```

---

## Task 14: Library Page

**Files:**
- Create: `pages/library.tsx`

- [ ] **Step 1: Create pages/library.tsx**

```tsx
import React, { useEffect, useState } from 'react'
import AppShell from '../components/AppShell'
import { listLibraryItems } from '../lib/storage'
import type { LibraryItem } from '../types/project'

const FILE_TYPE_ICONS: Record<string, string> = { pdf: '📄', png: '🖼️', json: '📋' }

export default function LibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([])
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterProject, setFilterProject] = useState('')

  useEffect(() => {
    listLibraryItems().then(setItems)
  }, [])

  const projects = [...new Set(items.map(i => i.projectName))]

  const filtered = items.filter(item => {
    const matchSearch = !search || item.filename.toLowerCase().includes(search.toLowerCase()) || item.keywords.some(k => k.toLowerCase().includes(search.toLowerCase()))
    const matchType = !filterType || item.fileType === filterType
    const matchProject = !filterProject || item.projectName === filterProject
    return matchSearch && matchType && matchProject
  })

  return (
    <AppShell crumbs={[{ label: 'Library' }]}>
      <div className="flex-1 overflow-y-auto px-8 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-text mb-6">Library</h1>

          {/* Search and filters */}
          <div className="flex gap-3 mb-6 flex-wrap">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by filename or keyword…"
              className="flex-1 min-w-48 bg-surface border border-border rounded-lg px-4 py-2 text-sm text-text outline-none focus:border-accent"
            />
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text outline-none focus:border-accent"
            >
              <option value="">All types</option>
              <option value="pdf">PDF</option>
              <option value="png">PNG</option>
              <option value="json">JSON</option>
            </select>
            <select
              value={filterProject}
              onChange={e => setFilterProject(e.target.value)}
              className="bg-surface border border-border rounded-lg px-3 py-2 text-sm text-text outline-none focus:border-accent"
            >
              <option value="">All projects</option>
              {projects.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Items grid */}
          {filtered.length === 0 ? (
            <div className="text-center py-20 text-muted">
              <div className="text-5xl mb-4">📚</div>
              <p className="font-medium text-text mb-1">No files yet</p>
              <p className="text-sm">Documents and images generated during your projects will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {filtered.map(item => (
                <div key={item.id} className="bg-surface border border-border rounded-xl p-4 hover:border-accent transition-colors">
                  <div className="text-3xl mb-3">{FILE_TYPE_ICONS[item.fileType] || '📁'}</div>
                  <p className="font-medium text-sm text-text truncate mb-1">{item.filename}</p>
                  <p className="text-xs text-muted mb-2">{item.projectName} · {item.phaseId}</p>
                  <p className="text-xs text-muted">{new Date(item.createdAt).toLocaleDateString()}</p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    {item.keywords.slice(0, 3).map(kw => (
                      <span key={kw} className="text-xs bg-surface-2 border border-border px-1.5 py-0.5 rounded">{kw}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add pages/library.tsx
git commit -m "feat: add Library page with keyword search and filters"
```

---

## Task 15: Wire Up _app.tsx and Clean Up Old Files

**Files:**
- Modify: `pages/_app.tsx`
- Delete: `pages/project-start/` directory

- [ ] **Step 1: Update pages/_app.tsx**

```tsx
import '../styles/globals.css'
import type { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />
}
```

(No change needed if already minimal — the global CSS import is sufficient.)

- [ ] **Step 2: Remove old project-start page**

```bash
rm -rf "/Users/vw4absz/Documents/I&I/UXORA/pages/project-start"
```

- [ ] **Step 3: Remove old ProjectSidebar and replace components**

The old `components/ProjectSidebar.tsx` is superseded by `components/LeftNav.tsx`. Remove it:

```bash
rm "/Users/vw4absz/Documents/I&I/UXORA/components/ProjectSidebar.tsx"
rm "/Users/vw4absz/Documents/I&I/UXORA/components/QuestionnaireEditor.tsx"
rm "/Users/vw4absz/Documents/I&I/UXORA/components/QuestionnaireViewer.tsx"
```

- [ ] **Step 4: Run all tests**

```bash
cd "/Users/vw4absz/Documents/I&I/UXORA" && npm test
```

Expected: All tests pass.

- [ ] **Step 5: Start dev server and verify**

```bash
npm run dev
```

Open: http://localhost:3000/login
Expected: Login page with UXORA branding.
Then log in and verify: home page, create project, navigate phases.

- [ ] **Step 6: Commit cleanup**

```bash
git add -A
git commit -m "chore: remove old components and wire up final app structure"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Home page with prompt, Create Project, 3 recent projects (Task 6)
- ✅ Introduction screen with UXORA description and phase choice (Task 7)
- ✅ Project Start — collect info or generic plan (Task 9)
- ✅ Project Kick Off — checklist with download hint (Task 10)
- ✅ Project Plan — individual or generic (Task 11)
- ✅ Understand — users + usage context + interviews (Task 12)
- ✅ Define — persona, user journey, user stories, problem statement (Task 13)
- ✅ Ideation — workshop, generate, cluster (Task 13)
- ✅ Design — concept sheet, proposals, inspiration (Task 13)
- ✅ Testing — prototype, prepare, moderate, evaluate (Task 13)
- ✅ Complete — summary of all phases (Task 13)
- ✅ Library — keyword search, file type / project filters (Task 14)
- ✅ Auth (stub) — login with username + password (Task 5)
- ✅ Left sidebar nav — logo, menu, phases tree with checkmarks (Task 4)
- ✅ Top nav — breadcrumbs, share button (Task 4)
- ✅ Bottom input — text + file drag-drop + disclaimer (Task 4)
- ✅ Confidence badges — low/medium/high + Suggestion + Used documents (Task 3)
- ✅ Adapted banner (Task 3)
- ✅ Action buttons below each response (Task 3)
- ✅ Right panel 200px (Task 4)
- ✅ 200px left gutter in main area (Task 4)
- ✅ Chat history persisted to localforage (Task 2)
- ✅ Phase completion with checkmark in sidebar (Task 2)

**Not implemented in this plan (future work):**
- Real AI API calls (all responses are pre-written — add AI integration separately)
- Actual PDF generation (browser print is suggested; full jsPDF implementation is a separate task)
- Image generation for designs
- User profile management (edit username/password)
- Real-time share feature
