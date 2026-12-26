# ZenStudy

**Study. Recover. Return. Repeat.**

ZenStudy is a planned study and recovery application. This repository currently
contains only the Next.js application foundation for Sprint 0. Product
features are not implemented.

## Current status

- Next.js App Router, TypeScript, and Tailwind CSS are configured.
- A minimal placeholder home page confirms that the application runs.
- Linting, TypeScript type checking, and production build scripts are available.
- Authentication, dashboards, tasks, timers, database schema, product APIs, and
  AI features are not implemented.
- The ORM, authentication provider, AI provider, storage provider, hosting
  provider, and testing framework remain unresolved. No package is installed
  for any of those choices.

## Prerequisites

- Node.js 24 or later.
- npm 11 or later.
- Git.
- No database, Docker, or cloud account is needed for this foundation.

## Install dependencies

```bash
npm install
```

Use `npm ci` for a clean install from the committed `package-lock.json`.

## Configure environment variables

No environment variables are required for the current foundation. The
`.env.example` file contains comments only.

To create a local environment file:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Private environment files (`.env`, `.env.local`, `.env.*`) are ignored by Git.
Only `.env.example` is tracked. Never put real keys, passwords, tokens, or
database credentials in `.env.example`.

## Start the development server

```bash
npm run dev
```

Open `http://localhost:3000`. Stop the server with `Ctrl+C`.

## Available scripts

| Command               | Purpose                                            |
| --------------------- | -------------------------------------------------- |
| `npm run dev`         | Start the Next.js development server               |
| `npm run build`       | Create a production build                          |
| `npm run start`       | Serve the production build                         |
| `npm run lint`        | Run ESLint with zero warnings allowed              |
| `npm run typecheck`   | Generate Next.js route types and run TypeScript    |

## Run checks

```bash
npm run lint
npm run typecheck
npm run build
```

## Verify locally

1. Run `npm install`.
2. Run `npm run dev`.
3. Open `http://localhost:3000` and confirm the ZenStudy placeholder page loads.
4. Run `npm run lint`, `npm run typecheck`, and `npm run build`.

Next.js generates `next-env.d.ts` and `.next/` during development, type
generation, and build. Both are ignored by Git.

## Project documentation

- [`AGENTS.md`](AGENTS.md) — engineering rules.
- [`DECISIONS.md`](DECISIONS.md) — proposed and accepted technical decisions.
- [`MEMORY.md`](MEMORY.md) — durable project context.
- [`WORKFLOWS.md`](WORKFLOWS.md) — development and review procedures.
