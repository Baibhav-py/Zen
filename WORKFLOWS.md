# WORKFLOWS.md — ZenStudy Development and Operations

**Status:** Initial procedures; adapt commands to the actual repository after inspection.  
**Purpose:** Define repeatable development, verification, and operational procedures.

## 1. Before starting

1. Read `AGENTS.md`.
2. Read the relevant sections of `MEMORY.md`.
3. Check `DECISIONS.md` for accepted decisions and unresolved proposals.
4. Read the relevant product requirement and acceptance criteria.
5. Inspect the repository, package manager, scripts, environment requirements, and current branch.
6. Confirm the task does not depend on an unresolved product or architecture decision.

Do not run destructive commands or change shared infrastructure without explicit approval.

## 2. Local development setup

The exact commands depend on the package manager and repository configuration. Do not assume npm, pnpm, or yarn until checking the lockfile.

Typical setup sequence:

```bash
# 1. Clone the repository
git clone <repository-url>
cd <repository-directory>

# 2. Install dependencies using the repository's package manager
# npm ci
# pnpm install --frozen-lockfile
# yarn install --frozen-lockfile

# 3. Create local environment configuration
cp .env.example .env.local

# 4. Fill required local values securely
# Never commit .env.local

# 5. Start local development
# npm run dev
# or the equivalent script for the selected package manager
```

Before running, inspect `package.json` and project documentation for the canonical commands. Never invent missing environment variable values. Ask the project owner for credentials or use approved local development credentials.

## 3. Feature development workflow

1. Translate the task into acceptance criteria.
2. Identify affected product modules and data flows.
3. Check for existing domain logic and reusable components.
4. Identify security, privacy, accessibility, and migration implications.
5. If the task requires a new technical decision, add a proposed entry to `DECISIONS.md` and obtain approval where required.
6. Create a feature branch.
7. Implement the smallest complete vertical slice.
8. Add or update tests.
9. Run the relevant quality gates.
10. Update documentation and open a pull request.

Do not start implementation when a required product rule, data permission, or destructive operation is unresolved.

## 4. Branch management

Recommended branch naming:

- `main` — protected, releasable branch.
- `feat/<short-description>` — feature work.
- `fix/<short-description>` — bug fixes.
- `docs/<short-description>` — documentation-only work.
- `chore/<short-description>` — tooling and maintenance.

Typical sequence:

```bash
git switch main
git pull --ff-only
git switch -c feat/<short-description>

# Make changes and run checks.

git status
git add <specific-files>
git commit -m "feat: describe the change"
git push -u origin feat/<short-description>
```

Open a PR against `main`. Do not force-push shared branches unless the team has explicitly agreed to it. Do not commit secrets, local databases, build output, or personal environment files.

## 5. Database migration workflow

For any database change:

1. Confirm the database platform and local development workflow.
2. Describe the schema change and its compatibility impact.
3. Review ownership, authorization, RLS, constraints, indexes, and data retention.
4. Create a new versioned migration using the project's migration tool.
5. Review the generated SQL before applying it.
6. Test the migration against a disposable local or test database.
7. Test both allowed and denied access paths.
8. Verify rollback or forward-recovery strategy.
9. Include the migration and relevant tests in the same PR as the feature.
10. Document operational steps for any nontrivial data migration.

Never edit an already-applied migration in a shared environment. Create a new corrective migration instead.

**Approval gate:** Obtain explicit human approval before applying destructive migrations, resetting shared databases, changing production policies, or modifying production data.

## 6. Testing workflow

Use the tools configured in the repository. The following are required categories, not a claim that specific test tools are already installed.

- Unit tests: domain logic, calculations, validation, and state transitions.
- Integration tests: service/API/database interactions.
- Authorization tests: user ownership, role restrictions, and RLS policies.
- UI tests: critical form and interaction behaviour.
- End-to-end tests: the essential study-to-break-to-return journey.

Suggested checks, if matching scripts exist:

```bash
# Replace with the actual scripts in package.json
npm run lint
npm run typecheck
npm run test
npm run build
```

Also run the relevant migration, RLS, accessibility, dependency, and secret-scanning checks configured by the project.

Record the exact commands and outcomes. If a check cannot run, state why; do not report it as passed.

## 7. Debugging workflow

1. Reproduce the issue with clear steps.
2. Record expected versus actual behaviour.
3. Inspect relevant logs and the smallest relevant code path.
4. Check recent changes and configuration.
5. Determine whether the cause is UI, domain logic, API, database, authorization, or external integration.
6. Create a regression test where practical.
7. Fix the underlying cause rather than hiding the symptom.
8. Run the regression test and relevant broader checks.
9. Remove temporary debug output and ensure logs contain no secrets or sensitive user data.
10. Document any remaining limitation.

Do not disable security controls or weaken types to make a symptom disappear.

## 8. Build verification

Before requesting review or preparing a release:

- Confirm dependencies install from the committed lockfile.
- Run linting.
- Run TypeScript type checking.
- Run unit and integration tests.
- Run the production build.
- Run relevant end-to-end and security checks.
- Confirm environment variables are documented and no secret is committed.
- Review the diff for unrelated changes and generated files.
- Verify critical user flows manually or through automated tests.

A successful local build does not prove production configuration, authorization, or database policies are correct.

## 9. Deployment workflow

Deployment provider and environment strategy must be confirmed in the repository and accepted decisions.

General release sequence:

1. Confirm the target commit and approved PR.
2. Confirm CI checks pass.
3. Review database migrations and deployment order.
4. Confirm required environment variables exist in the target environment.
5. Deploy to preview/staging where available.
6. Verify authentication, task creation, focus session, break, return, and history.
7. Verify logs and monitoring for errors.
8. Obtain human approval before production release.
9. Deploy to production using the approved process.
10. Run post-deployment smoke tests.
11. Record the release commit, date, outcome, and known issues.

Never print secrets in deployment logs or share them in chat.

## 10. Rollback and incident response

Before a release, identify the rollback approach for both application code and database changes.

If a deployment causes a serious issue:

1. Assess user impact and preserve relevant diagnostic evidence without exposing private data.
2. Notify the project owner/team.
3. Stop further rollout.
4. Roll back application code using the hosting provider's approved mechanism if safe.
5. Do not blindly reverse database migrations. Prefer a reviewed forward fix when data may have changed.
6. Disable or degrade a faulty non-core integration if possible without disrupting core study flows.
7. Verify the essential user journey after mitigation.
8. Record the incident, cause, impact, mitigation, and prevention actions.

Production data deletion, destructive database rollback, or other irreversible recovery action requires explicit human approval.

## 11. Pull request and review procedure

A PR must state:

- What problem it solves and which requirement it addresses.
- What changed and which modules are affected.
- Whether database schema, RLS, or permissions changed.
- Security, privacy, and accessibility considerations.
- Tests and exact commands run, with results.
- Screenshots or recordings for significant UI changes where useful.
- Known limitations and follow-up tasks.
- Documentation and decision-log updates.

Reviewers should verify correctness, maintainability, authorization, migration safety, test quality, and scope. Merge only after required checks pass and a human reviewer approves.

## 12. Documentation maintenance

Update the appropriate document when facts change:

- `AGENTS.md`: engineering rules or mandatory constraints.
- `MEMORY.md`: durable project context, architecture, implementation status, or known limitations.
- `DECISIONS.md`: decision rationale, approval, rejection, or supersession.
- `WORKFLOWS.md`: repeatable development or operational procedures.

Avoid duplicating long explanations across documents. Link to the document that owns the information.

## 13. Initial repository setup checklist

Before feature implementation begins:

- [ ] Confirm the actual repository root and existing files.
- [ ] Confirm package manager and installed dependencies.
- [ ] Confirm framework and TypeScript strict configuration.
- [ ] Confirm lint, type-check, test, and build scripts.
- [ ] Confirm environment variable names and safe `.env.example`.
- [ ] Confirm local database and migration workflow, if applicable.
- [ ] Confirm authentication and authorization design.
- [ ] Confirm branch protection and PR review process.
- [ ] Confirm CI quality gates.
- [ ] Resolve proposed decisions that block implementation.
- [ ] Replace provisional commands and stack notes with verified repository facts.
