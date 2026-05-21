Manual install and setup instructions for UXORA

What was created by the scaffold
- Next.js (TypeScript) scaffold at repo root: package.json, tsconfig.json, next-env.d.ts, pages/, styles/, tailwind.config.js, postcss.config.js
- ESLint (.eslintrc.json) and Prettier (.prettierrc) configs
- Jest config (jest.config.ts, jest.setup.ts)
- README.md, LICENSE, .gitignore
- .github/copilot-instructions.md noting this repo uses the using-superpowers skill (invoke it at session start)

Why manual steps are needed
- Automated dependency installs (pnpm/npm) failed on this machine. Keep the created files and run installs locally.

Recommended local steps (pnpm preferred)
1. Ensure Node 18+ and pnpm are installed. To enable corepack-based pnpm: 
   - corepack enable
   - corepack prepare pnpm@latest --activate
2. From the repository root:
   - pnpm install
   - pnpm add next react react-dom
   - pnpm add -D typescript @types/react @types/node tailwindcss postcss autoprefixer eslint eslint-config-next prettier eslint-config-prettier eslint-plugin-prettier jest ts-jest @types/jest @testing-library/react @testing-library/jest-dom @testing-library/user-event
3. Start dev server: pnpm dev

npm alternative
1. npm install
2. npm install next react react-dom
3. npm install -D typescript @types/react @types/node tailwindcss postcss autoprefixer eslint eslint-config-next prettier eslint-config-prettier eslint-plugin-prettier jest ts-jest @types/jest @testing-library/react @testing-library/jest-dom @testing-library/user-event
4. npm run dev

Useful scripts (defined in package.json)
- dev: next dev
- build: next build
- start: next start
- lint: next lint
- test: jest

Troubleshooting
- If pnpm fails with a Node/corepack error, update Node or run the corepack commands above.
- If installs fail due to network/timeouts, retry or switch registry: npm config set registry https://registry.npmjs.org/
- If you want the full install logs, request them and they will be provided.

Next steps you can ask me to do
- Re-run installs (I can retry but earlier attempts failed on this machine)
- Revert the scaffolded files
- Show the full install log
- Make further project customizations (add pages, API routes, CI)

Note: this repo is configured to use the using-superpowers skill — future Copilot sessions should invoke it at session start.
