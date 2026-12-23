# AGENTS.md — ZenStudy Engineering Rules

**Status:** Initial project rules  
**Applies to:** All human contributors and coding agents working in this repository  
**Authority:** This file defines engineering rules. It does not replace the product requirements in the PRD or the rationale recorded in `DECISIONS.md`.

## 1. Project objective

ZenStudy supports the cycle:

> **Study. Recover. Return. Repeat.**

The initial product should make the core study/recovery cycle reliable before adding advanced AI features. Do not expand MVP scope without an explicit product decision.

## 2. Source-of-truth hierarchy

When instructions conflict, stop and report the conflict. Do not silently choose.

1. Explicit, current instruction from the project owner.
2. Approved product requirements / PRD.
3. Accepted entries in `DECISIONS.md`.
4. This file (`AGENTS.md`) for engineering rules.
5. `MEMORY.md` for current project context.
6. `WORKFLOWS.md` for operational procedures.
7. Existing implementation, only where it does not conflict with the above.

A proposed or rejected decision is not an approved requirement. Do not treat an assumption as a decision.

## 3. Required working behaviour

Before making changes:

- Read this file and the relevant sections of `MEMORY.md`, `DECISIONS.md`, and `WORKFLOWS.md`.
- Inspect the existing repository structure and package scripts.
- Identify the relevant PRD requirements and acceptance criteria.
- Check whether an accepted decision already governs the task.
- State assumptions and unresolved questions before implementing anything that depends on them.

During work:

- Make the smallest coherent change that satisfies the task.
- Preserve existing working behaviour unless the task explicitly changes it.
- Do not fabricate product rules, pricing, limits, retention periods, or user-facing claims.
- Do not introduce a new dependency, service, database object, or architectural pattern without explaining why.
- Keep unrelated formatting and refactoring out of the change.

After work:

- Run the applicable checks in `WORKFLOWS.md`.
- Report exactly what changed, what was tested, what failed, and what remains unverified.
- Update project documentation when architecture, implementation status, known limitations, or accepted decisions change.

## 4. TypeScript and code quality

When TypeScript is used:

- Keep `strict: true` in the TypeScript configuration.
- Do not weaken compiler settings to make errors disappear.
- Avoid `any`. Prefer `unknown` and narrow it safely.
- Do not use non-null assertions (`!`) unless the invariant is documented and cannot be expressed more safely.
- Define explicit types for public module boundaries, API inputs/outputs, and domain operations.
- Prefer discriminated unions for stateful workflows.
- Use exhaustive handling for important unions; use `never` checks where appropriate.
- Avoid duplicated domain rules across client and server. The server is authoritative.
- Keep functions focused and modules cohesive.

## 5. SOLID and design principles

Apply SOLID pragmatically:

- **Single Responsibility:** A module should have one clear reason to change.
- **Open/Closed:** Prefer extension points over repeatedly modifying stable core logic.
- **Liskov Substitution:** Implementations must honour the contracts of their abstractions.
- **Interface Segregation:** Keep interfaces small and task-specific.
- **Dependency Inversion:** Domain logic should not depend directly on UI frameworks or infrastructure details.

Do not create abstractions merely to demonstrate a pattern. Avoid premature microservices, excessive layers, generic frameworks, and speculative abstractions.

## 6. Organisation boundaries

Use a modular structure. Keep product domains separated, for example:

- **Attention Engine:** study-session lifecycle, focus timing, interruption events and session persistence.
- **Break Manager:** break lifecycle, bounded break activities and return transitions.
- **Return Summarizer:** later-stage context reconstruction and study resumption support.
- **Tasks and Subjects:** task and subject management.
- **Identity and Profile:** authentication-linked profile and preferences.
- **Progress:** session history and progress summaries.

Exact paths must follow the repository's existing structure and any accepted architecture decision. Do not create duplicate implementations of the same domain service.

Rules:

- UI components render and collect input; they should not own authoritative business rules.
- Domain services implement business operations and invariants.
- Repository/data-access modules isolate database interaction.
- API/server actions validate input, authenticate the caller, authorize the operation, invoke domain logic, and return safe results.
- Shared schemas and types belong in an intentional shared location; avoid circular imports.
- Keep AI integrations behind a server-side service boundary. Core study, task, and break functionality must not depend on an AI provider being available.

## 7. Naming conventions

Use consistent, descriptive names:

- Components and types: `PascalCase`.
- Variables, functions and methods: `camelCase`.
- Constants: `UPPER_SNAKE_CASE` only for true constants; otherwise use `camelCase`.
- Files: follow the established framework convention; use consistent kebab-case for ordinary modules where possible.
- Database tables and columns: use the project's chosen SQL naming convention consistently (recommended `snake_case`).
- Boolean names should read clearly, such as `isActive`, `hasEnded`, or `canResume`.
- Avoid unclear abbreviations and generic names such as `data`, `handler`, or `utils` when a domain-specific name is practical.

## 8. Validation, errors and state

- Validate all untrusted input at server boundaries.
- Use Zod schemas for runtime validation if Zod is part of the accepted stack.
- Client-side validation improves usability but never replaces server-side validation.
- Treat authentication and authorization as separate checks.
- Return safe, structured errors. Do not expose stack traces, secrets, SQL details, or internal provider responses to users.
- Log diagnostic details server-side without logging passwords, access tokens, private student data, or sensitive uploaded content.
- Represent loading, success, empty, and error states in the UI.
- Do not silently swallow exceptions.
- Use explicit state transitions for focus and break lifecycles; reject invalid transitions.

## 9. Security and privacy rules

- Follow least privilege for users, services, agents, and integrations.
- Enforce authorization on the server for every protected operation.
- If Supabase is used, enable and test Row Level Security (RLS) on user-owned data tables.
- Never expose a Supabase service-role key, AI-provider key, or other secret to browser code.
- Keep secrets in environment variables or the approved secret manager; commit only safe example values in `.env.example`.
- Never trust a user ID, role, price, duration, ownership claim, or permission supplied by the client without server verification.
- Use parameterized database operations; do not construct SQL from untrusted strings.
- Restrict file upload types, sizes, ownership, and access. Use private storage by default unless public access is explicitly required.
- Avoid collecting personal data that is not necessary for a defined product purpose.
- Do not expose private user data through logs, analytics, URLs, public APIs, or shared links.
- Define and review age-appropriate privacy, consent, retention, and deletion requirements before public release. Do not invent legal compliance claims.
- Apply rate limits and abuse controls to authentication, AI, upload, and other costly or sensitive endpoints.
- Review dependency provenance, permissions, update policy, and known vulnerabilities.

## 10. Database access and migrations

- Database access belongs in server-side data-access modules or approved server-only code.
- Do not query protected tables directly from arbitrary UI components.
- Never rely on client-side filtering as an authorization mechanism.
- Every migration must be reviewed, ordered, reproducible, and committed with the feature that requires it.
- Do not edit an already-applied migration in a shared environment; create a corrective migration.
- Prefer additive, backward-compatible changes where practical.
- Include indexes, constraints, and RLS policies deliberately; test them.
- Do not use production data for local development unless explicitly authorized and appropriately protected.
- Do not run destructive migrations, reset a shared database, or alter production data without explicit human approval.
- Keep schema types and migration history in sync.

## 11. Timers and lifecycle logic

For focus and break timers:

- Persist authoritative timestamps and lifecycle state; do not make a browser interval the source of truth.
- Recalculate elapsed time from persisted timestamps after refresh, tab suspension, or reconnection.
- Make completion and state-changing operations idempotent where duplicate requests are possible.
- Define valid transitions and handle stale or concurrent updates.
- Do not assume a timer continued accurately merely because a client component remained mounted.

## 12. Testing requirements

Every meaningful feature change must include appropriate tests:

- Unit tests for domain rules, calculations, and state transitions.
- Integration tests for API/service/database behaviour.
- Authorization and RLS tests for protected data.
- Component or interaction tests for critical UI behaviour.
- End-to-end tests for essential user journeys.

At minimum, protect the pilot journey:

1. Register/sign in.
2. Create or select a subject.
3. Create a task.
4. Start a focus session.
5. Record an interruption or pause.
6. Complete/end the session.
7. Start and finish or skip a break.
8. Return to study.
9. View session history.

Do not claim a test passed unless it was actually run and its result observed.

## 13. Accessibility and UI

- Build responsive layouts for supported screen sizes.
- Use semantic HTML and accessible names.
- Ensure keyboard access and visible focus indicators.
- Associate form fields with labels and provide understandable validation messages.
- Do not communicate status using colour alone.
- Respect reduced-motion preferences.
- Target WCAG 2.2 AA as the project accessibility goal; report any known gaps rather than claiming conformance without an audit.

## 14. Forbidden patterns

Do not:

- Disable TypeScript strictness or lint rules just to bypass errors.
- Use `any` as a shortcut for unresolved types.
- put secrets in client bundles, source control, screenshots, or logs.
- rely on client-side checks for authorization, ownership, pricing, or other trusted decisions.
- expose service-role credentials to the browser.
- build a timer whose only source of truth is `setInterval`.
- allow AI/provider failure to block core study and break flows.
- add unapproved features, dependencies, MCP servers, agents, or external services.
- make undocumented destructive database changes.
- use mock data in production paths without clearly isolating it.
- suppress errors without handling or reporting them.
- mark untested work as complete.
- invent product facts where the PRD or owner has not specified them.

## 15. Pull request requirements

Every PR must include:

- Purpose and linked requirement/task.
- Summary of implementation.
- Important design or data-flow changes.
- Database migration and RLS impact, if any.
- Security/privacy impact.
- Tests and commands run, with actual outcomes.
- Screenshots or recordings for material UI changes where useful.
- Known limitations and follow-up work.
- Documentation updates, including `MEMORY.md` or `DECISIONS.md` when applicable.

A PR is not ready to merge if required checks fail, authorization is unreviewed, a migration is unsafe, or acceptance criteria are unmet. Human review and merge approval remain required.

## 16. When uncertain

Stop before making irreversible or security-sensitive assumptions. Ask the project owner, or document the uncertainty and propose options. Never convert uncertainty into an undocumented product rule.
