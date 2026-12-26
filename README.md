# ZenStudy

**Study. Recover. Return. Repeat.**

ZenStudy is a planned study and recovery application. This repository currently
contains only the Next.js application foundation for Sprint 0. Product
features are not implemented.

## Current status

- Next.js App Router, TypeScript, and Tailwind CSS are configured.
- Supabase Auth with email and password is implemented: signup, login, logout,
  and server-side protection for dashboard routes.
- A minimal placeholder home page and placeholder dashboard pages exist.
- Demo login code is prepared, but the demo account has not been created yet.
- Dashboards, tasks, timers, database schema, product APIs, and AI features are
  not implemented.
- The ORM, AI provider, storage provider, hosting provider, and full testing
  tooling remain unresolved. No package is installed for those choices.

## Prerequisites

- Node.js 24 or later.
- npm 11 or later.
- Git.
- A Supabase project for authentication (local development only needs the
  project URL and publishable key in `.env.local`).

## Install dependencies

```bash
npm install
```

Use `npm ci` for a clean install from the committed `package-lock.json`.

## Configure environment variables

Copy `.env.example` to `.env.local` and fill in the Supabase values:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

| Variable | Required | Used in | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Browser and server | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Browser and server | Supabase publishable (anon) key. |
| `SUPABASE_DEMO_EMAIL` | No | Server only | Email of the dedicated demo user. |
| `SUPABASE_DEMO_PASSWORD` | No | Server only | Password of the dedicated demo user. |

Use the project URL and publishable key from the Supabase project settings.
Never use a service-role or secret key for ordinary login or demo login.
Leave the demo variables empty until the demo account exists.

Private environment files (`.env`, `.env.local`, `.env.*`) are ignored by Git.
Only `.env.example` is tracked. Never put real keys, passwords, tokens, or
database credentials in `.env.example`.

When the Supabase values are missing or invalid, login and signup show a setup
message instead of failing with a raw error. The app still starts.

## Authentication

- **Signup:** `/register`. Email, password, and confirm password are validated
  in the browser and again on the server action.
- **Login:** `/login`. Email and password with a show/hide password control.
- **Logout:** the button in the dashboard header. It revokes the current
  session and redirects to `/login`.
- **Protected routes:** all pages under `src/app/(dashboard)` require a signed-in
  user. `src/app/(dashboard)/layout.tsx` verifies the user on the server with
  `supabase.auth.getUser()` and redirects to `/login` when the user is missing.
  Signed-in users who open `/login` or `/register` are redirected to `/home`.
- **Session refresh:** `src/proxy.ts` (Next.js 16 Proxy convention) refreshes
  the Supabase session cookies on each request.

### Local Supabase setup

1. Create or open the Supabase project.
2. In Supabase project settings, copy the project URL and publishable key into
   `.env.local`.
3. Set the Auth Site URL to the local app URL (for example
   `http://localhost:3000`) so email links return to the app.
4. Restart `npm run dev` after changing `.env.local`.

### Email confirmation

Signup behaviour follows the Supabase project setting for email confirmation.

- If confirmation is required, signup shows a message to check the email inbox
  and does not sign the user in. After confirming, the user logs in normally.
- If confirmation is disabled, signup signs the user in and redirects to
  `/home`.

### Test signup, login, and logout locally

1. Fill in `.env.local` and run `npm run dev`.
2. Open `/register`, create an account, and confirm the email if required.
3. Open `/login`, log in, and confirm the redirect to `/home`.
4. Open `/home` in a private window or after logout and confirm the redirect
   to `/login`.
5. Click **Log out** in the dashboard header and confirm the redirect to
   `/login`.

### Demo login status: pending

Demo login is prepared but not active. The dedicated demo Supabase user has
not been created yet, so the demo button is disabled and shows a
configuration-pending message. Do not use a personal account for the demo.

To activate it later:

1. Create a dedicated demo user in Supabase Auth.
2. Add `SUPABASE_DEMO_EMAIL` and `SUPABASE_DEMO_PASSWORD` to `.env.local` and
   to the deployment environment. These values are server-only.
3. Confirm the demo user has no admin privileges.
4. Define and test RLS policies that isolate demo data before claiming demo
   data isolation is complete. No demo schema or RLS policy exists yet.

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
| `npm test`            | Run unit tests with the Node.js test runner       |

## Run checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` uses the Node.js built-in test runner on `tests/identity/*.test.mts`.
It covers form validation, safe error messages, route guard redirects, logout
session scope, and the demo-login pending state. Live Supabase signup, login,
logout, and dashboard access need real Supabase credentials and are not covered
by these unit tests.

## Verify locally

1. Run `npm install`.
2. Run `npm run dev`.
3. Open `http://localhost:3000` and confirm the ZenStudy placeholder page loads.
4. With Supabase credentials set, follow the auth test steps above.
5. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`.

Next.js generates `next-env.d.ts` and `.next/` during development, type
generation, and build. Both are ignored by Git.

## Project documentation

- [`AGENTS.md`](AGENTS.md) — engineering rules.
- [`DECISIONS.md`](DECISIONS.md) — proposed and accepted technical decisions.
- [`MEMORY.md`](MEMORY.md) — durable project context.
- [`WORKFLOWS.md`](WORKFLOWS.md) — development and review procedures.
