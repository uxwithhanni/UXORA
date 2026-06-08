# 🪄 UXORA

**UXORA** is an AI-powered UX coach that guides non-experts step by step through the entire product design process — from project kick-off all the way to a user-friendly, tested product.

It follows the **Design Thinking** methodology and breaks the journey into 8 guided phases:

> Project Start → Kick Off → Project Plan → Understand → Define → Ideation → Design → Testing → ✅ Done

Each phase is driven by a multi-agent AI that gives you smart recommendations, generates documents (personas, user stories, journey maps, and more), and keeps you on track — no UX experience required.

---

## 🚀 Running UXORA Locally

### What you need first

Make sure you have these installed on your computer:

- [Node.js](https://nodejs.org/) (version 18 or higher)
- [npm](https://www.npmjs.com/) (comes with Node.js)

---

### Step 1 — Clone or download the project

If you haven't already, get the code onto your machine:

```bash
git clone [<your-repo-url>](https://github.com/uxwithhanni/UXORA.git)
cd UXORA
```

---

### Step 2 — Install dependencies

Run this once to install everything the project needs:

```bash
npm install
```

---

### Step 3 — Set up your AI provider

UXORA uses AI to power its coaching. By default it runs **completely free** using [OpenCode](https://opencode.ai/).

Copy the example environment file:

```bash
cp .env.local .env.local.bak   # optional backup
```

Open `.env.local` in any text editor and choose one of the options below:

#### Option A — Free (OpenCode, no API key needed)
Leave `.env.local` as-is. Make sure OpenCode is running:

```bash
opencode serve
```

#### Option B — Groq (fast, free tier available)
1. Get a free API key at [console.groq.com](https://console.groq.com)
2. Edit `.env.local`:
   ```
   AI_PROVIDER=groq
   GROQ_API_KEY=your-key-here
   ```

#### Option C — Ollama (fully local, no internet needed)
1. Install [Ollama](https://ollama.com) and pull a model: `ollama pull llama3.2`
2. Edit `.env.local`:
   ```
   AI_PROVIDER=ollama
   ```

---

### Step 4 — Start the app

```bash
npm run dev
```

Then open your browser and go to: **[http://localhost:3000](http://localhost:3000)** 🎉

---

## 🛠️ All Available Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode (with live reload) |
| `npm run build` | Build the app for production |
| `npm run start` | Run the production build |
| `npm run lint` | Check the code for style issues |
| `npm run test` | Run the test suite |

---

## 📁 Project Structure (quick overview)

```
UXORA/
├── pages/          # App pages & API routes
├── src/            # Core app logic & components
├── components/     # Reusable UI components
├── lib/            # Shared utilities & AI integrations
├── styles/         # Global styles
├── public/         # Static assets (images, icons)
├── docs/           # Documentation & design specs
└── .env.local      # Your local environment config (never commit this!)
```

---

## 💡 Tips

- **First time?** Start by clicking **"New Project"** on the home page and let UXORA walk you through everything.
- **No AI key yet?** Use the free OpenCode option — it works out of the box.
- **Corporate network issues?** The `NODE_TLS_REJECT_UNAUTHORIZED=0` setting in `.env.local` handles SSL proxy issues automatically.

---

## 📄 License

See [LICENSE](./LICENSE) for details.
