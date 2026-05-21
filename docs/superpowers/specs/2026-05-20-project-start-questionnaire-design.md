# Project Start — Questionnaire (Markdown-like WYSIWYG) Design

Summary

Implement an MVP Project Start flow that lets users create projects by filling a GUI-editable questionnaire. The questionnaire editor is a Markdown-like WYSIWYG that generates structured fields behind the scenes (questions, blocks, validation). Focus: UX, persistence (local + optional profile later), draft/save/submit flows, and exportable PDFs.

Architecture

- Frontend: Next.js pages for Project Start; React components for Editor, Questionnaire Viewer, Project Sidebar. State stored in client (indexedDB/localStorage) and in-memory store (zustand or context).
- Backend: none for MVP; future API layer will persist projects to user profile. All AI generation steps call external AI services via server endpoints later.
- Data flow: Editor -> serialized structured JSON -> saved as draft -> submit -> Project Plan generator (placeholder for now).

Components

- QuestionnaireEditor (Markdown-like WYSIWYG)
  - Markdown editor with special shortcodes/blocks for question types (text, multi-select, single-select, checkbox, scale)
  - Preview that renders the structured questionnaire and allows editing question metadata (required, help text, options)
- QuestionnaireViewer
  - Renders form for end-users to answer; supports saving drafts and validation
- ProjectStartPage
  - Flow control: Create project name, open editor, save draft, submit
- Sidebar
  - Shows recent projects (max 3), project list, phase progress

Data model (JSON)

- Project: { id, name, createdAt, updatedAt, status: 'draft'|'active'|'complete', questionnaire }
- Questionnaire: { blocks: [{ id, title, questions: [{ id, type, label, options?, required, help? }] }] }

Acceptance criteria (MVP)

1. Create new project with name (or auto-name). 2. Edit questionnaire in WYSIWYG and save as draft. 3. Open questionnaire as a fillable form and save answers locally. 4. Submit completed questionnaire to mark Project Start complete and produce a placeholder Project Plan. 5. Export questionnaire or checklist as PDF. 6. Recent projects shown on start page.

UX notes

- Show "Uncertainties detected" badge when required/insufficient answers exist.
- Provide clear Save Draft and Submit actions.
- Allow downloading questionnaire/checklist as PDF.

Next steps

1. Spec self-review and small fixes. 2. If approved, write implementation plan (tasks, estimates) via writing-plans skill. 3. Implement frontend screens and local persistence.


Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
