UXORA — UX Plan (Project Start focus)

Pages & Screens
- Start page: central prompt, Create Project button, 3 recent projects, quick links
- Project workspace: left sidebar (projects + phases), top breadcrumb, main canvas (phase content), right side panel (200px) for context/actions
- Project Start editor: Markdown-like WYSIWYG editor with Preview and metadata controls
- Questionnaire Viewer: fillable form, Save Draft, Submit, Export PDF
- Library: search bar, filters, previews
- Profile/Auth screens: sign in/up, project access

Key Interactions
- Create project -> name prompt -> open Editor (auto-saved draft)
- Edit questionnaire -> live preview -> Save Draft (stores to localforage) -> Submit (validate required fields, mark phase complete)
- Export -> generate printable view in new tab for PDF
- Sidebar navigation -> shows phase states and checkmarks; clicking phase opens last-summary or editor
- Input field (bottom): global short prompts, file upload drag-and-drop

Wireframe notes
- Layout: 3-column visual: left 240px, center fluid, right 200px; top nav with breadcrumbs and Share
- Editor area: split vertically: left WYSIWYG, right Preview; toolbar for shortcodes
- Visual language: neutral, accessible colors, 16px body font, clear CTA hierarchy

Validation & Acceptance
- Create project creates storable project and appears in recent list
- Editor saves drafts; drafts reload correctly on refresh
- Viewer renders questionnaire JSON and allows saving answers
- Submit validates required questions and marks phase complete
- Export opens printable page with questionnaire content

Next steps
- Low-fidelity wireframes (optional)
- Implement components per plan (already started)

Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>
