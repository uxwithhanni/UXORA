# Copilot instructions for this repository

Status: repository currently contains no source files or config (empty top-level).

1) Build, test, and lint commands
- None detected in this repository at the time this file was generated.
- When present, Copilot should look for commands in this order and use them if found:
  - Node: package.json > scripts (npm run <script> / pnpm / yarn); single test: npm test -- <pattern> or npm run test -- -t "<name>"
  - Python: pyproject.toml / setup.cfg / tox.ini; single test: pytest path::test_function
  - Go: go test ./... and go test ./pkg/path -run TestName
  - Rust: cargo test -- <testname>
  - Makefile: make <target>
  - Generic: inspect CI config files (.github/workflows) for commands to mirror locally

2) High-level architecture
- No files found to analyze. Future Copilot sessions should:
  - Detect top-level manifest files (package.json, pyproject.toml, go.mod, Cargo.toml) to infer language and entry points.
  - If a `src/`, `app/`, `packages/` or `services/` directory exists, treat the repo as a single-app or monorepo accordingly.
  - For web/front-end projects, prefer `src/` or `packages/*` and look for framework markers (next.config.js, vite.config, angular.json).
  - For backend services, look for `cmd/`, `internal/`, `server/`, `api/` and frameworks (Express, FastAPI, Spring).

3) Key conventions for Copilot to follow in this repo
- Prefer discovering build/test/lint commands from manifest files or CI workflow files rather than guessing.
- When editing or creating CI workflows, keep `.github/workflows` as the authoritative source for runnable commands.
- For adding new code, create a small README or top-level manifest entry that documents how to build/test/lint — Copilot should update `.github/copilot-instructions.md` when changing those commands.
- If multiple package managers are present (yarn/pnpm/npm), prefer `pnpm` > `yarn` > `npm` if lockfile indicates usage (pnpm-lock.yaml, yarn.lock, package-lock.json).

4) AI assistant / helper config files checked
- Searched for and found none: CLAUDE.md, .cursorrules, .cursor/, AGENTS.md, .windsurfrules, CONVENTIONS.md, AIDER_CONVENTIONS.md, .clinerules.

5) Editing and commit guidance for Copilot
- When creating `.github/copilot-instructions.md` or CI changes, include a short rationale in the PR body and reference this file.
- Keep changes minimal and add concrete commands and file paths rather than vague descriptions.

---

Summary: created .github/copilot-instructions.md with detection notes and guidance for future Copilot sessions. This project will use the 'using-superpowers' skill — future Copilot sessions should invoke the using-superpowers (superpowers) skill at session start. Please tell me if you want this expanded with language-specific commands or to configure MCP servers for this project.