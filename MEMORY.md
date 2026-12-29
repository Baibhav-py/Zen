# MEMORY.md — ZenStudy Project Knowledge

**Status:** Initial project context; verify against the current repository before implementation.  
**Purpose:** Preserve durable project knowledge so contributors and coding agents do not need to rediscover it from chat history.

## 1. Product identity

**Name:** ZenStudy  
**Tagline:** “Study. Recover. Return. Repeat.”

The product is organised around a recurring cycle:

1. **Study** — support focused work and preserve session context.
2. **Recover** — provide bounded, intentional breaks.
3. **Return** — help the student resume study with minimal friction.

The central product idea is to reduce the disruption between studying, taking a break, and returning to the task.

## 2. Product scope and priorities

### MVP / P0

Prioritise a dependable core experience:

- Authentication and profile.
- Subject management.
- Task management.
- Attention Engine: focus sessions, timer, session lifecycle and interruption tracking.
- Break Manager: break sessions, bounded break activities and break completion/skip.
- Session history and a basic progress overview.
- Reliable persistence and recovery after refresh/reconnection.

Do not delay this core experience for advanced AI features.

### Later / P1

Planned later-stage capabilities include:

- Return Summarizer and AI-assisted context refresher.
- Mini quizzes.
- Weekly analytics.
- PDF Library.
- Session journal.
- Break recommendations.

### Later / P2

Advanced ideas include:

- Syllabus Intelligence.
- Doubt Vault.
- Revision Radar.
- Question Autopsy.
- Adaptive recommendations.
- Advanced AI assistant.

These are roadmap groupings, not a commitment to implement every item. Confirm priorities against the latest approved PRD and project-owner direction before scheduling.

## 3. Core modules

### Attention Engine

Responsible for focus sessions, task context, interruptions, session persistence, and reliable elapsed-time calculation.

### Break Manager

Responsible for break lifecycle, bounded break activities, break timing, and the transition back to study.

### Return Summarizer

A later-stage capability to reconstruct what the student was doing and make resumption easier. It must not be a dependency of the MVP's core timer.

### Supporting modules

- Identity and Profile.
- Subjects and Tasks.
- Session History and Progress.
- AI Service Layer (later-stage and isolated from core workflows).

## 4. Architecture direction

**Proposed direction:** a modular monolith with a separately bounded, server-side AI service layer.

A modular monolith keeps the initial system simpler to develop and deploy while preserving domain boundaries. Do not split into microservices without an accepted decision explaining the need.

Architectural principles:

- Keep domain logic separate from presentation and infrastructure.
- Keep database access behind server-side data-access boundaries.
- Validate requests at server boundaries.
- Enforce authorization on the server and at the database policy layer where supported.
- AI-provider outages must not prevent core task, focus-session, or break operations.
- Use explicit lifecycle state transitions and persistent timestamps for timers.

## 5. Technology stack

The following stack was previously proposed as a practical baseline. **Treat it as provisional until confirmed in `DECISIONS.md` and verified against the actual repository.**

| Area | Proposed technology | Status |
|---|---|---|
| Web framework | Next.js App Router | Proposed |
| Language | TypeScript, strict mode | Proposed |
| Styling | Tailwind CSS | Proposed |
| UI components | shadcn/ui, Lucide | Proposed |
| Backend/data | Supabase PostgreSQL | Proposed |
| Authentication | Supabase Auth, email + password | Accepted (DEC-006) |
| File storage | Supabase Storage | Proposed |
| Runtime validation | Zod | Proposed |
| Forms | React Hook Form | Proposed |
| Notifications | Sonner | Proposed |
| AI | Server-side LLM provider integration | Provider undecided |
| Hosting | Vercel | Proposed |
| Version control | Git and GitHub | Proposed |
| Testing | Node.js built-in test runner for unit tests; integration and browser test tooling undecided | Partially decided |

Only the authentication and unit-test entries above are accepted so far. The other rows remain proposed pending owner approval. Do not assume a package is installed merely because it appears in this table. Inspect `package.json`, lockfiles, environment configuration, and repository state.

## 6. Data model direction

An initial conceptual data model may include:

- `profiles`
- `subjects`
- `user_preferences`
- `tasks`
- `study_sessions`
- `session_events`
- `break_activities`
- `break_sessions`

This is a planning list, not an approved final schema. Confirm field definitions, relationships, constraints, indexes, retention rules, and RLS policies before creating migrations.

General conventions:

- Every user-owned record must have a clear ownership model.
- Use database constraints for invariants that must hold regardless of client behaviour.
- Store timestamps consistently and define the timezone/display policy.
- Keep schema changes in version-controlled migrations.
- Never treat client-supplied ownership or role values as trusted.

## 7. Important lifecycle behaviour

### Study session

The proposed lifecycle is:

`IDLE → ACTIVE ↔ PAUSED → COMPLETED / ENDED`

Define exact semantics for pause, resume, manual end, completion, interruption, and recovery before implementing edge cases.

### Break session

The proposed lifecycle is:

`READY → ACTIVE → COMPLETED / SKIPPED / ENDED → RETURN`

Define what each terminal state means and how the study session resumes.

### Timer reliability

Persist lifecycle state and timestamps. Calculate elapsed time from persisted data rather than relying on a continuously running browser interval. Reconcile state after refresh, sleep, tab suspension, or network interruption. Prevent duplicate completion effects.

## 8. Development and collaboration

The project is expected to use Git-based collaboration. A three-person division was previously discussed:

- Frontend/UI.
- Backend/database.
- Core logic/integration/testing.

Treat this as a suggested division, not a fixed assignment. Use feature branches and pull requests; protect the main branch and avoid direct commits to it.

The repository's actual branch strategy and commands must be recorded in `WORKFLOWS.md`.

## 9. Quality and security expectations

- TypeScript strict mode.
- SOLID principles applied pragmatically.
- Runtime validation at server boundaries.
- Server-side authentication and authorization.
- RLS and policy tests if Supabase is adopted.
- Unit, integration, and end-to-end tests.
- Lint, type-check, build, and security checks in CI.
- Accessible, responsive UI; WCAG 2.2 AA is the target.
- Secrets kept out of source control and browser bundles.
- Privacy, consent, retention, and deletion requirements reviewed before public launch.

See `AGENTS.md` for mandatory implementation rules.

## 10. Current implementation status

**Verified against the local repository on 2026-12-27:**

- Next.js foundation (Issue #1): **Implemented** — Next.js 16.5.3 App Router, TypeScript strict mode, Tailwind CSS, lint, typecheck, and build scripts.
- Supabase email/password authentication (Issue #2): **Implemented in code** — signup with immediate sign-in when Supabase email confirmation is disabled (session cookies stored by the SSR server client, redirect to `/home`), a clear error when signup returns no session, login, logout, server-side dashboard protection using `supabase.auth.getUser()`, Next.js 16 Proxy session refresh that skips `/auth/callback` and pending PKCE verifier cookies, PKCE email confirmation callback kept at `/auth/callback` with explicit `emailRedirectTo`, safe handling for invalid/expired/used confirmation links, and disabled login/signup states when Supabase is not configured.
- Authentication unit tests: **Tested** — `npm test` (Node.js built-in test runner) covers validation, safe error mapping, route redirect rules, logout scope, configuration validation, signup/login action logic, signup with and without a session, duplicate-email errors, session retrieval, proxy session refresh and PKCE verifier preservation, confirmation callback with missing/invalid/expired/already-used codes, session cookie persistence after signup and exchange, disabled form states, and the demo-login activation gate. Supabase HTTP calls are mocked.
- Live Supabase signup with confirmation disabled, login/logout, and protected dashboard access: **Not verified** — needs real Supabase credentials in `.env.local` and Supabase email-confirmation setting disabled in the dashboard.
- Demo login: **In progress (disabled)** — server-side action, disabled UI state, and a code activation gate (`DEMO_LOGIN_ACTIVATED = false`) exist. Demo environment values alone do not enable it; the dedicated demo account and demo RLS policies do not exist yet.
- Dashboards, tasks, focus/break timers, database schema and migrations, product APIs, AI features: **Not started**.
- Deployment: **Not started**.

Update this section after inspecting the repository. Use explicit labels such as `Not started`, `In progress`, `Implemented`, `Tested`, and `Deployed`. Do not mark a feature implemented merely because a plan or mockup exists.

## 11. Known risks and open questions

Resolve these before the relevant implementation or public release:

- Create a dedicated Supabase demo user and reviewed, tested RLS policies before enabling Demo Login or claiming demo data isolation. Enabling also requires changing the code activation gate in an approved change.
- Confirm Supabase Email Confirmation stays disabled for the MVP, and configure Auth Site URL and Redirect URLs (including the kept `/auth/callback`) for each environment.
- Verify live signup (immediate session, refresh persistence, no-session error), login/logout, and protected dashboard access end to end against the real Supabase project.
- Review authentication rate limits and abuse controls before public release.

- Confirm the final framework, hosting, database, and package versions.
- Confirm the final database schema and RLS policy model.
- Specify exact study and break lifecycle semantics.
- Define timer behaviour for offline use, concurrent tabs, device sleep, and stale sessions.
- Define AI provider, data sent to it, consent, retention, cost limits, and failure behaviour.
- Define student privacy, age-appropriate consent, data retention, account deletion, and incident handling.
- Confirm supported browsers/devices and accessibility acceptance criteria.
- Verify the actual repository structure and existing implementation before creating or moving files.

## 12. How to maintain this file

Update `MEMORY.md` when durable project knowledge changes, including:

- An architecture or stack decision is accepted or superseded.
- A module's responsibility changes.
- A major feature is implemented and verified.
- A significant known bug or limitation is discovered or resolved.
- A development instruction changes.

Do not turn this file into a daily activity log. Put decision reasoning in `DECISIONS.md` and repeatable procedures in `WORKFLOWS.md`.
