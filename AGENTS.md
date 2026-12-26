# LevelUp engineering instructions

## Scope and progress

- Read docs/PRODUCT_SPEC.md and docs/PROGRESS.md before changing the application.
- The product specification is supplied. Follow docs/PRODUCT_SPEC.md and the dependency-ordered roadmap.
- Follow inspect, plan, configure, execute, test, debug, fix, retest, verify, document.
- Keep docs/PROGRESS.md and docs/TEST_REPORT.md accurate. Record commands, outcomes, unresolved blockers, and next steps. Never claim a check passed without execution evidence.
- Continue independent authorized work when blocked. After three materially different unsuccessful repairs, document the blocker and proceed with independent work.

## Efficiency

- Read only documentation and source files relevant to the current task. Avoid unnecessary exhaustive repository scans.
- Reuse existing implementations and components.
- Keep progress summaries concise.
- Prefer targeted tests during development. Avoid repeating successful checks unless relevant changes warrant a rerun.
- Run all mandatory verification before completing a milestone or merging.
- Preserve security, correctness, and existing test coverage.
- Set measurable acceptance criteria and bound the number of improvement iterations. Stop when the approved requirements are verified.

## Code and architecture

- Use strict TypeScript. Avoid any, unsafe casts, unchecked assertions, and suppressed compiler errors.
- Keep App Router pages and route handlers thin. Place privileged database and authentication logic in src/server and reusable UI in src/components/ui.
- Add business modules under src/features when the approved specification establishes their boundaries. Keep module APIs small and dependencies explicit.
- Prefer simple, readable code and reuse existing behavior. Install dependencies only for a concrete requirement.
- Run Prettier, ESLint, and TypeScript checks. Use the committed npm lockfile and npm ci in CI.

## Security and data integrity

- Validate untrusted input with Zod at server boundaries. Authorize every privileged operation on the server.
- Keep server secrets and database code behind server-only imports. Never log credentials, cookies, tokens, or personal data.
- Keep .env files, credentials, database files, and generated artifacts out of Git. Commit only placeholder .env.example values.
- Use Prisma parameterization, reviewed migrations, database constraints, and transactions for related writes. Preserve existing data and backward compatibility.
- Do not run destructive migrations or resets without explicit approval. Review production migration safety and recovery before release.
- Delegate password and session security to the authentication library. Confirm email verification, recovery, provider, and tenancy requirements before enabling sign-up.
- Keep sandboxing and approval checks enabled. Request permission for system-level installations and privileged actions.

## Performance and user experience

- Prefer Server Components. Use client components only for interactive behavior.
- Bound database queries, add indexes for actual access patterns, and measure performance before optimizing.
- Use semantic HTML, accessible names, visible focus, keyboard access, sufficient contrast, and reduced-motion support where animation exists.
- Verify responsive behavior at mobile and desktop sizes. Surface useful loading and error states for actual workflows.

## Verification and Git safety

- Run npm run verify and npm run verify:security before declaring the foundation ready. Start the local database first.
- Add meaningful unit, database integration, and browser tests for new behavior and regressions.
- Preserve all existing user changes. Never force-push, discard work, rewrite shared history, or delete database volumes without explicit permission.
- Use a separate development branch and draft PR for hosted verification when local tooling is unavailable. Merge only after required checks pass. The user authorized this as the default workflow. Check the remote branch before pushing and preserve unrelated user work.
- Require explicit human approval before public deployment, production migrations, paid resources, or external publishing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
