# ZenStudy

**Study. Recover. Return. Repeat.**

ZenStudy is a planned study and recovery application. This repository currently
contains only the Next.js application foundation for Sprint 0. Product
features are not implemented.

## Current status

- Next.js App Router, TypeScript, and Tailwind CSS are configured.
- Supabase Auth with email and password is implemented: signup with immediate
  sign-in when email confirmation is disabled, login, logout, a kept PKCE
  email confirmation callback, and server-side protection for dashboard routes.
- A minimal placeholder home page and placeholder dashboard pages exist.
- Demo login code is prepared, but Demo Login stays disabled by a code gate
  until the demo account and its data isolation policies exist.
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
Leave the demo variables empty until the demo account exists. Demo environment
values alone do not enable Demo Login; see the Demo login section.

Private environment files (`.env`, `.env.local`, `.env.*`) are ignored by Git.
Only `.env.example` is tracked. Never put real keys, passwords, tokens, or
database credentials in `.env.example`.

When the Supabase values are missing or invalid, login and signup show one
setup message and disable their inputs and buttons instead of failing with a
raw error. The app still starts.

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
  the Supabase session cookies on each request. It skips `/auth/callback` and
  only runs when a Supabase session cookie is present, so pending PKCE verifier
  cookies are not cleared before the callback exchanges the code.

### Local Supabase setup

1. Create or open the Supabase project.
2. In Supabase project settings, copy the project URL and publishable key into
   `.env.local`.
3. In **Authentication → URL Configuration**, set the **Site URL** to the app
   origin (for example `http://localhost:3000`). Add the callback URL to
   **Redirect URLs**, for example:
   - `http://localhost:3000/auth/callback`
   - If you run the dev server on another port (for example `3100`), add
     `http://localhost:3100/auth/callback` too.
   - Add the same `/auth/callback` URL for each deployed origin.
4. For the MVP, **Confirm email** is disabled in **Authentication → Providers →
   Email** in the Supabase dashboard. Signup then returns a session and signs
   the user in right away. Keep the callback URL and route for compatibility
   and future email confirmation use.
5. Restart `npm run dev` after changing `.env.local`.

### Signup and email confirmation

For the MVP, Supabase Email Confirmation is disabled in the Supabase dashboard.
Signup uses the existing Supabase SSR architecture.

- During signup, the server action sets an explicit `emailRedirectTo` to
  `<app origin>/auth/callback` from the request headers. The callback URL stays
  allowlisted for compatibility and future use. Do not add wildcard or untrusted
  redirect URLs.
- `supabase.auth.signUp()` returns a session when email confirmation is disabled.
  The existing server-side cookie adapter stores the session cookies, and the
  action redirects to `/home`. The session persists across page refreshes.
- If signup succeeds but returns no session, the form shows an error that
  automatic sign-in is unavailable and that the Supabase email-confirmation
  settings should be checked. It does not report a login.
- The `/auth/callback` route remains available. When an email link is used,
  Supabase verifies the token and redirects to `/auth/callback?code=...`.
  `src/app/auth/callback/route.ts` exchanges the code for a session with
  `supabase.auth.exchangeCodeForSession()` and redirects to `/home`. The proxy
  skips this route so the pending PKCE verifier cookie survives until the
  exchange finishes.
- If the link is invalid, expired, already used, or has no code, the route
  redirects to `/login` with a fixed notice key. The login page shows a safe
  message for that key and never reflects raw provider errors or user-supplied
  URLs. All callback destinations are fixed (`/home` or `/login`) and never come
  from the query string.

Live Supabase signup has not been tested yet. The signup session flow, cookie
persistence, callback, code exchange, and invalid/expired link behaviour are
covered by unit tests with mocked Supabase clients.

### Test signup, login, and logout locally

1. Fill in `.env.local` and run `npm run dev`.
2. Open `/register`, create an account, and confirm the redirect to `/home`
   without an email confirmation link. Refresh `/home` and confirm the session
   persists.
3. Open `/login`, log in, and confirm the redirect to `/home`.
4. Open `/home` in a private window or after logout and confirm the redirect
   to `/login`.
5. Click **Log out** in the dashboard header and confirm the redirect to
   `/login`.
6. Open a used or expired confirmation link and confirm a safe message appears
   on `/login`.

### Demo login status: disabled

Demo login is prepared but disabled. The dedicated demo Supabase user has not
been created yet, so the demo button is disabled and shows a pending message.
Do not use a personal account for the demo.

Demo Login requires three separate conditions: Supabase configuration, both
demo environment values, and an explicit code activation gate. The gate is
`DEMO_LOGIN_ACTIVATED = false` in `src/features/identity/demo.ts`. Environment
variables alone never enable Demo Login. Never use an admin or service-role
credential for Demo Login.

To activate it later, all of these must happen first:

1. Create a dedicated demo user in Supabase Auth.
2. Add `SUPABASE_DEMO_EMAIL` and `SUPABASE_DEMO_PASSWORD` to `.env.local` and
   to the deployment environment. These values are server-only.
3. Confirm the demo user has no admin privileges.
4. Define and test RLS policies that isolate demo data before claiming demo
   data isolation is complete. No demo schema or RLS policy exists yet.
5. Only after review, change the code activation gate in an approved change.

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
session scope, Supabase configuration validation, signup and login action logic,
signup with and without a returned session, duplicate-email errors, session
retrieval, proxy session refresh and PKCE verifier preservation, the PKCE
confirmation callback with invalid, expired, missing, and already-used codes,
session cookie persistence after signup and after a successful exchange,
disabled login/signup states, and the demo-login activation gate. Supabase HTTP
calls are mocked; no real credentials are used.
Live Supabase signup, login, logout, and dashboard access need a real Supabase
project and are not covered by these unit tests.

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
