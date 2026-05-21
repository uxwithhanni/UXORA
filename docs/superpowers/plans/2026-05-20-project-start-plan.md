# Project Start: Questionnaire Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the Project Start flow: project creation, Markdown-like WYSIWYG questionnaire editor, fillable questionnaire viewer, local persistence, and PDF export.

**Architecture:** Frontend-only MVP using Next.js. Editor produces structured JSON stored in IndexedDB/localStorage. Viewer reads JSON to render forms. PDF export uses html-to-pdf or browser print-to-PDF.

**Tech Stack:** Next.js (React), TypeScript, Tailwind CSS, localforage (IndexedDB), react-markdown + custom shortcodes, react-hook-form, jsPDF or html2pdf.

---

### Task 1: Project Start Page and Routing

**Files:**
- Create: `pages/project-start/index.tsx`
- Create: `components/ProjectSidebar.tsx`
- Modify: `pages/_app.tsx` (add global layout import)

- [ ] **Step 1: Create Project Start page shell**

```tsx
// pages/project-start/index.tsx
import React from 'react'
import ProjectSidebar from '../../components/ProjectSidebar'

export default function ProjectStart() {
  return (
    <div className="flex">
      <ProjectSidebar />
      <main className="flex-1 p-6"> 
        <h1 className="text-2xl font-bold">Project Start</h1>
        <p>Start a new project or open recent ones.</p>
      </main>
    </div>
  )
}
```

- [ ] **Step 2: Create ProjectSidebar**

```tsx
// components/ProjectSidebar.tsx
import React from 'react'

export default function ProjectSidebar(){
  return (
    <aside className="w-64 border-r p-4">
      <h2 className="font-semibold">Projects</h2>
      <button className="mt-4 btn">Create new project</button>
      <div className="mt-6">Recent projects</div>
    </aside>
  )
}
```

- [ ] **Step 3: Wire routing**

Run: `npm run dev` and open http://localhost:3000/project-start
Expected: Page loads with sidebar and heading.

Commit after each step.

### Task 2: Data model and local persistence helper

**Files:**
- Create: `lib/storage.ts`
- Create: `types/project.ts`

- [ ] **Step 1: Add Project and Questionnaire types**

```ts
// types/project.ts
export type QuestionType = 'text'|'textarea'|'select'|'multiselect'|'checkbox'|'scale'

export interface Question { id: string; type: QuestionType; label: string; options?: string[]; required?: boolean; help?: string }
export interface Block { id: string; title?: string; questions: Question[] }
export interface Questionnaire { blocks: Block[] }

export interface Project { id: string; name: string; createdAt: string; updatedAt: string; status: 'draft'|'active'|'complete'; questionnaire: Questionnaire }
```

- [ ] **Step 2: Implement storage helper using localForage**

```ts
// lib/storage.ts
import localforage from 'localforage'
import type { Project } from '../types/project'

localforage.config({ name: 'uxora' })

export async function saveProject(project: Project){
  await localforage.setItem(`project:${project.id}`, project)
}
export async function getProject(id:string){
  return await localforage.getItem<Project>(`project:${id}`)
}
export async function listProjects(){
  const keys = await localforage.keys()
  const projects: Project[] = []
  for(const k of keys){ if(k.startsWith('project:')){ const p = await localforage.getItem<Project>(k); if(p) projects.push(p) } }
  return projects
}
```

Run tests after implementing (no tests yet). Commit.

### Task 3: WYSIWYG editor (Markdown-like) - failing test first

**Files:**
- Create: `components/QuestionnaireEditor.tsx`
- Create test: `tests/components/QuestionnaireEditor.test.tsx`

- [ ] **Step 1: Write failing test**

```tsx
// tests/components/QuestionnaireEditor.test.tsx
import { render, screen } from '@testing-library/react'
import QuestionnaireEditor from '../../components/QuestionnaireEditor'

test('renders editor textarea', () => {
  render(<QuestionnaireEditor />)
  expect(screen.getByPlaceholderText(/write your questionnaire/i)).toBeInTheDocument()
})
```

- [ ] **Step 2: Implement minimal editor**

```tsx
// components/QuestionnaireEditor.tsx
import React, { useState } from 'react'

export default function QuestionnaireEditor(){
  const [value,setValue] = useState('')
  return (
    <div>
      <textarea placeholder="Write your questionnaire in markdown-like format" value={value} onChange={e=>setValue(e.target.value)} className="w-full h-64 border" />
    </div>
  )
}
```

- [ ] **Step 3: Run tests and ensure pass**
Run: `npm test -- tests/components/QuestionnaireEditor.test.tsx`
Expected: PASS

Commit.

### Task 4: Questionnaire Viewer (react-hook-form)

**Files:**
- Create: `components/QuestionnaireViewer.tsx`
- Test: `tests/components/QuestionnaireViewer.test.tsx`

- [ ] **Step 1: Implement Viewer skeleton that reads JSON props and renders inputs**

```tsx
// components/QuestionnaireViewer.tsx
import React from 'react'
import { useForm } from 'react-hook-form'
import type { Questionnaire } from '../types/project'

export default function QuestionnaireViewer({ questionnaire }: { questionnaire: Questionnaire }){
  const { register, handleSubmit } = useForm()
  return (
    <form onSubmit={handleSubmit(()=>{})}>
      {questionnaire.blocks.map(b=> (
        <section key={b.id}>
          <h3>{b.title}</h3>
          {b.questions.map(q => (
            <div key={q.id}>
              <label>{q.label}</label>
              <input {...register(q.id)} />
            </div>
          ))}
        </section>
      ))}
      <button type="submit">Submit</button>
    </form>
  )
}
```

Run and test manually.

### Task 5: Hook up Editor -> Save Draft -> Viewer flow

**Files:**
- Modify: `pages/project-start/index.tsx`
- Use: `components/QuestionnaireEditor.tsx`, `components/QuestionnaireViewer.tsx`, `lib/storage.ts`

- [ ] **Step 1: Implement flow controls (create project, open editor, save draft)**

Provide code block (omitted here due to length) — implement straightforward React state and storage calls.

### Task 6: PDF export

**Files:**
- Create: `lib/exportPdf.ts`
- Use jsPDF or html2pdf in Viewer print function

Implement export helper and wire to Viewer. Provide example code.

### Task 7: Tests, E2E, and polish

Add unit tests for storage, editor, viewer; add e2e smoke test (playwright) if desired.

---

Spec coverage checklist:
- Project creation: Task 1+5
- WYSIWYG editor: Task 3
- Fillable viewer: Task 4
- Local persistence: Task 2 + 5
- PDF export: Task 6

Plan saved to `docs/superpowers/plans/2026-05-20-project-start-plan.md`

Plan complete. Two execution options: Subagent-driven (recommended) or Inline Execution. Which approach to use?
