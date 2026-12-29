# DECISIONS.md — ZenStudy Technical Decisions

**Purpose:** Record the reasoning behind technical and product-engineering decisions.  
**Rule:** A discussion, suggestion, or implementation does not automatically become an accepted decision.

## 1. Decision status

Use only these statuses:

- **proposed** — under consideration; not authority to implement.
- **accepted** — approved and authoritative until superseded.
- **superseded** — replaced by a later accepted decision.
- **rejected** — considered and not selected.

Record dates as `YYYY-MM-DD`. If the date or approval is unknown, write `TBD` rather than inventing it.

## 2. Entry template

Copy this template for each new decision:

```md
## DEC-XXX — Short decision title

- **Date:** YYYY-MM-DD
- **Status:** proposed | accepted | superseded | rejected
- **Owner/approver:** TBD
- **Area:** Product | Architecture | Frontend | Backend | Data | Security | Operations

### Context and problem
What needs to be decided, and why?

### Options considered
1. Option A — advantages and disadvantages.
2. Option B — advantages and disadvantages.
3. Option C — advantages and disadvantages.

### Selected decision
State the selected option clearly. If still proposed, state the current recommendation.

### Reasoning
Explain why this option is preferred and what constraints matter.

### Consequences
- Positive consequences:
- Trade-offs:
- Required follow-up:

### Related records
- Requirements:
- Files/modules:
- Supersedes / superseded by:
```

## 3. Initial decision register

The following entries preserve the current planning direction. They are deliberately marked **proposed** because the project context does not establish formal approval for these technical choices.

## DEC-001 — Build the MVP around the Study–Recover–Return cycle

- **Date:** TBD
- **Status:** proposed
- **Owner/approver:** TBD
- **Area:** Product

### Context and problem
ZenStudy needs a coherent first release rather than a broad collection of loosely connected study tools.

### Options considered
1. Build a broad feature set, including advanced AI and analytics, from the beginning.
2. Build the core study, break, and return cycle first, then add advanced capabilities.
3. Build isolated productivity tools without a central workflow.

### Selected decision
Prioritise the reliable Study → Recover → Return cycle for the MVP.

### Reasoning
The core cycle is the product's defining experience. Reliability and continuity should be demonstrated before adding advanced intelligence.

### Consequences
- Positive consequences: a clearer MVP, smaller initial scope, and testable end-to-end journey.
- Trade-offs: advanced AI and analytics are deferred.
- Required follow-up: map every MVP feature to an approved PRD requirement and acceptance criteria.

### Related records
- Requirements: ZenStudy PRD v1.0; verify exact requirement IDs against the source PRD.

## DEC-002 — Use a modular monolith as the initial architecture

- **Date:** TBD
- **Status:** proposed
- **Owner/approver:** TBD
- **Area:** Architecture

### Context and problem
The project needs clear module boundaries without the operational overhead of distributed services at an early stage.

### Options considered
1. A single unstructured application.
2. A modular monolith with explicit domain boundaries.
3. Multiple independently deployed microservices.

### Selected decision
Use a modular monolith as the proposed initial architecture.

### Reasoning
It supports cohesive modules and simpler deployment while allowing the project to evolve. There is no established need for microservices yet.

### Consequences
- Positive consequences: simpler local development, deployment, and cross-module transactions.
- Trade-offs: module boundaries must be enforced through code organisation and review.
- Required follow-up: approve module boundaries and dependency rules in an architecture note.

### Related records
- Files/modules: `MEMORY.md`; architecture documentation to be added.

## DEC-003 — Isolate AI behind a server-side service boundary

- **Date:** TBD
- **Status:** proposed
- **Owner/approver:** TBD
- **Area:** Architecture | Security

### Context and problem
AI features may depend on external providers that can fail, change, or incur usage costs.

### Options considered
1. Call AI providers directly from UI components.
2. Put AI calls behind a server-side service boundary.
3. Make all core workflows dependent on AI.

### Selected decision
Keep AI integrations server-side and isolated from core study workflows.

### Reasoning
Provider credentials must remain private, and provider outages must not prevent essential task, focus-session, or break operations.

### Consequences
- Positive consequences: safer credential handling, provider flexibility, and graceful degradation.
- Trade-offs: additional server-side integration and monitoring work.
- Required follow-up: choose provider, define data minimisation, consent, cost limits, timeouts, and fallback behaviour before AI release.

### Related records
- Files/modules: AI Service Layer; `AGENTS.md`; `MEMORY.md`.

## DEC-004 — Use persisted timestamps as the timer source of truth

- **Date:** TBD
- **Status:** proposed
- **Owner/approver:** TBD
- **Area:** Backend | Data

### Context and problem
Browser timers can be delayed or suspended by tab throttling, device sleep, refreshes, and network interruptions.

### Options considered
1. Treat a client-side interval as the authoritative elapsed-time counter.
2. Persist lifecycle state and timestamps, then derive elapsed time.
3. Require a continuously connected server timer for all sessions.

### Selected decision
Persist authoritative lifecycle state and timestamps, and derive elapsed time from them.

### Reasoning
Persisted timestamps allow recovery after refresh or suspension and reduce dependence on browser scheduling.

### Consequences
- Positive consequences: more reliable session recovery and consistent elapsed-time calculations.
- Trade-offs: lifecycle transitions, concurrency, clock assumptions, and idempotency need careful design.
- Required follow-up: define timestamp semantics, server/client clock policy, offline behaviour, and concurrent-tab handling.

### Related records
- Modules: Attention Engine; Break Manager.
- Files: `AGENTS.md`; `MEMORY.md`.

## DEC-005 — Proposed web application stack

- **Date:** TBD
- **Status:** proposed
- **Owner/approver:** TBD
- **Area:** Architecture | Frontend | Backend

### Context and problem
The project needs a maintainable web stack suitable for a TypeScript application with authentication, persistent data, forms, and responsive UI.

### Options considered
The project has not recorded a complete formal comparison. The current proposal is:
- Next.js App Router and TypeScript strict mode.
- Tailwind CSS and shadcn/ui.
- Supabase PostgreSQL, Auth, and Storage.
- Zod and React Hook Form.
- Sonner for notifications.
- Vercel hosting.
- Server-side LLM integration for later AI features.

### Selected decision
This stack remains a proposal pending owner approval and repository verification.

### Reasoning
The proposed tools provide an integrated path for a TypeScript web application, UI composition, validation, authentication, and managed persistence.

### Consequences
- Positive consequences: a coherent potential development stack.
- Trade-offs: platform coupling, version compatibility, service costs, and operational constraints must be reviewed.
- Required follow-up: inspect the actual repository, compare alternatives where necessary, and record explicit approval before treating this as authoritative.

### Related records
- Files: `MEMORY.md`; `WORKFLOWS.md`.

## DEC-006 — Use Supabase Auth with email and password

- **Date:** TBD
- **Status:** accepted
- **Owner/approver:** Project owner (approved in the Issue #2 task brief; exact approval date not recorded)
- **Area:** Architecture | Security

### Context and problem
ZenStudy needs an authentication foundation for email/password login, signup, logout, and server-side protection of dashboard routes, while keeping credentials and provider details off the browser.

### Options considered
1. Supabase Auth with the official `@supabase/ssr` integration — aligns with the proposed Supabase stack, supports cookie-based server sessions in Next.js, and needs no custom password storage.
2. A custom credential system — adds password hashing, reset flows, and session security work without an accepted decision to own that risk.
3. A different hosted auth provider — possible, but no alternative was evaluated or approved.

### Selected decision
Use Supabase Auth with email and password through `@supabase/supabase-js` and `@supabase/ssr`. Keep session refresh in the Next.js 16 Proxy and verify users on the server with `supabase.auth.getUser()` for protected dashboard routes. Prepare Demo Login with server-only environment variables and a dedicated demo user; do not activate it until the demo account and RLS policies exist.

Implementation update (2026-12-27): use the SSR PKCE flow for email confirmation. Signup sets an explicit `emailRedirectTo` to the app's `/auth/callback` route. That route exchanges the returned `code` with `supabase.auth.exchangeCodeForSession()` and redirects only to fixed app paths (`/home` on success with a session, `/login` with a fixed notice key for invalid, expired, or already-used links). Never trust redirect URLs from the query string. Supabase redirect allowlists still restrict allowed callback origins. The Next.js proxy skips `/auth/callback` and only calls `getUser()` when a Supabase session cookie exists, because auth-js removes pending PKCE verifier cookies when `getUser()` runs without a session. Demo Login stays hard-disabled by a code activation gate even if demo environment variables are present; enabling it needs a separate approved change after the demo user and RLS policies are reviewed.

Implementation update (2026-12-29): for the MVP, Supabase Email Confirmation is disabled in the Supabase dashboard. Signup handles the session returned by `supabase.auth.signUp()` through the existing SSR server client, so session cookies persist and the action redirects to `/home`. If signup returns no session, the form shows an error that automatic sign-in is unavailable and the Supabase email-confirmation settings should be checked; it never reports a false login. The `/auth/callback` route and `emailRedirectTo` stay in place for compatibility and future use. Demo Login stays disabled.

### Reasoning
This follows the repository's proposed Supabase direction and the approved authentication choices for Issue #2. Server-side session verification avoids trusting client state for route protection. Keeping demo credentials server-only prevents exposing them in browser bundles.

### Consequences
- Positive consequences: working email/password signup, login, and logout; PKCE email confirmation through a dedicated callback route; safe messages for invalid or expired links; server-checked dashboard access; no new database schema or ORM needed for auth.
- Trade-offs: the app now depends on a Supabase project and its email-confirmation and redirect URL settings; the demo login stays disabled until setup and code activation are both complete.
- Required follow-up: configure Supabase Site URL and Redirect URLs including `/auth/callback`, create the dedicated demo Supabase user, configure its environment variables, define and test demo data RLS policies, review rate limiting before public release, and test live email confirmation end to end.

### Related records
- Requirements: Issue #2; PRD authentication requirements.
- Files/modules: `src/lib/supabase/`, `src/features/identity/`, `src/proxy.ts`, `src/app/(auth)/`, `src/app/auth/callback/route.ts`, `src/app/(dashboard)/layout.tsx`.
- Supersedes / superseded by: records acceptance of the authentication part of DEC-005; the rest of DEC-005 remains proposed.

## 4. Decision maintenance rules

- Never delete a historical decision simply because it is no longer current; mark it `superseded` or `rejected`.
- When superseding a decision, add a new entry and cross-reference both IDs.
- Keep entries focused on one decision.
- Record the approver and date when known.
- Update `MEMORY.md` when an accepted decision changes durable project context.
- Update `AGENTS.md` or `WORKFLOWS.md` only when the decision changes rules or procedures.
- If a decision is still open, keep it proposed and identify the next action needed to resolve it.
