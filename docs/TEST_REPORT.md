# Test report

Verified on 10 December 2026 with local PostgreSQL 18.7.

| Check                                  | Result                                  |
| -------------------------------------- | --------------------------------------- |
| Prisma migration and status            | VERIFIED, applied and schema up to date |
| Unit tests                             | VERIFIED, 8 passed                      |
| Database integration tests             | VERIFIED, 2 passed                      |
| ESLint                                 | VERIFIED, zero warnings                 |
| Production build and TypeScript        | VERIFIED, Next.js 16.5.1 compiled       |
| Playwright desktop and mobile Chromium | VERIFIED, 6 passed                      |
| npm audit                              | VERIFIED, zero vulnerabilities          |

Next.js warned about a lockfile in the parent Desktop directory. The build and browser tests passed. Hosted CI awaits a run on the pushed commit.

## M01 development branch

Standalone domain verification of the prepared patch: five tests passed, strict TypeScript domain check passed. New Vitest and Playwright tests are committed for hosted verification. No full application or browser pass is claimed for M01 yet.

Hosted CI run [48493535893](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48493535893) failed at Prettier in three files. Later checks were not executed. Formatting corrections are submitted for a fresh run; no pass is claimed yet.

Second hosted run [48494641168](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48494641168) passed the roadmap formatting check but still rejected two guest source files. The next run includes an early formatting check with an exact repair diff on failure. The existing verification command remains unchanged.

Third run [48495359479](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48495359479) succeeded for 46250a7: Prettier, ESLint, schema validation, type checking, 13 unit tests, 2 database tests, migration/status, production build, 8 desktop/mobile browser tests and dependency audit (zero vulnerabilities). PR #1 was merged. M02 checks are pending.

## Local Docker verification on 2026-12-10

The current main branch at 678b6e3 passed `npm run verify` against the healthy Compose PostgreSQL 18 container. Two migrations applied and Prisma reported the schema up to date. Prettier, ESLint, schema validation, type checking, 16 unit tests, 3 database integration tests, production build, and 10 desktop/mobile Playwright tests passed. `npm run verify:security` reported zero vulnerabilities. Hosted CI for this documentation update remains pending.

## Google workspace and private tasks

- `npm run verify:local` ran formatting, ESLint, schema validation, type checking and 18 passing unit tests. A new loopback PostgreSQL database applied all three migrations. Prisma reported the schema up to date.
- The first private-task integration test found a literal percent sign matched unrelated categories. After escaping the category filter, `vitest run --project integration` passed all four tests against the isolated database.
- `next build` completed with both protected routes dynamically rendered and the landing and guest routes static. The parent directory lockfile warning still appears.
- `npm run verify:security` reported zero dependency vulnerabilities. A real Google consent and callback check requires an operator-provided OAuth client.
- The first full desktop/mobile browser run passed 16 of 18. Both task tests found a completion checkbox that briefly reverted while the server saved. Added optimistic feedback, then used the filter's accessible combobox name in the test. The final targeted run, `playwright test tests/e2e/tasks.spec.ts --workers=2`, passed both projects against the production build. These checks include guest import retries, edits, completion, search status, refresh, deletion and preservation of the original guest record.

## Routine schedules

On Windows with Docker PostgreSQL, `npm run typecheck` passed. All three cases in `tests/unit/schedule.test.ts` passed, covering DST, midnight, leap day, anchored weekly intervals, rest days and month-end. The additive routine migration applied to `levelup_test`. The PostgreSQL integration test passed for owner isolation, concurrent duplicate records, future-date rejection, historical corrections and preservation of the original target after edits.

`npm run lint` and the Next.js production build passed. `playwright test tests/e2e/routines.spec.ts --workers=2` passed both desktop and mobile Chromium projects, including creating a minutes-based habit, recording completion, reloading, and correcting the historical amount.

## Task checklists

The fifth migration applied to the isolated Docker PostgreSQL database. `vitest run --project integration tests/integration/subtasks.test.ts` passed (one case) for concurrent retries, cross-account isolation, task deletion cascades, local-day carryover and stale date rejection. `next build` succeeded and `playwright test tests/e2e/checklist.spec.ts --workers=2` passed both desktop and mobile Chromium journeys.

## Goals and calendar

Migration six applied on the isolated PostgreSQL database. `vitest run --project integration tests/integration/planning.test.ts` passed including concurrent conflicting bookings, adjacent intervals, a 23-hour day, rejection of non-existent wall times, capacity-based suggestions and owner isolation. `next build` passed. Both desktop and mobile cases passed in `playwright test tests/e2e/planning.spec.ts --workers=2`, covering goal creation, milestone completion, calendar booking and conflict feedback.

[Planner PR verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49073315728) passed formatting, lint, schema and type checks, tests, production build and the dependency audit after fixing the formatting in `src/server/goal-detail.ts`.

## Transactional XP

The ledger migration applied to the isolated PostgreSQL database. `vitest run tests/unit/levels.test.ts tests/integration/rewards.test.ts` passed the initial level and ledger tests, including simultaneous duplicate completions, reversal dates, corrected routine targets, recovery-day streaks, owner isolation and account cleanup. The initial production build succeeded and both desktop and mobile cases in `playwright test tests/e2e/rewards.spec.ts --workers=2` passed for earning 10 XP, undoing the task and retaining the achievement.

With personal rewards included, `prisma migrate deploy` found all eight migrations applied to `levelup_test`. The two targeted Vitest cases passed again, covering duplicate creation and claims, insufficient XP, cross-account rejection, the Monday quest boundary and routine deletion. `npm run lint`, `tsc --noEmit` and `git diff --check` passed.

[PR #8 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49733332576) passed 22 unit tests, 8 PostgreSQL integration tests and 26 desktop/mobile Playwright cases. The production build succeeded and the dependency audit reported zero vulnerabilities.

## Focus timer

The ninth migration applied to the local Docker database `levelup_test`. `vitest run tests/unit/focus.test.ts tests/integration/focus.test.ts` passed three tests for duration bounds, invalid inputs, pause and resume, conflicting requests, task ownership, cancellation, midnight, subject totals and duplicate completion. The first type check found unsafe optional fields in page totals and note updates.

After preserving the stored note when the caller omits it and handling missing aggregates, `tsc --noEmit` and the three targeted Vitest cases passed again. `npm run lint` passed. The Playwright cases exercise multi-tab synchronization, refresh, a temporary disconnect, cancellation and scheduled breaks.

[PR #9 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49734606792) passed 24 unit tests, 9 database integration tests and 30 desktop/mobile browser cases. The production build passed and npm reported zero vulnerabilities.

## Universal goals

Before applying migration ten on `levelup_test`, a synthetic account received a goal with the previous required deadline. `prisma migrate deploy` succeeded. The original deadline, active state, normal priority, revision one and initial snapshot were verified before removing the synthetic account.

`vitest run tests/integration/universal-goals.test.ts tests/integration/planning.test.ts tests/integration/focus.test.ts` passed all three cases. Checks include cross-owner isolation, retained historical targets, stale revisions, multiple goals on a shared budget, explicit workload override, blocking conflicts even with an override, and focus attribution after task relinking. `tsc --noEmit` and `npm run lint` passed.

[PR #10 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49736466308) passed the production build, 24 unit tests, 10 PostgreSQL integration tests, 32 browser cases and the audit with zero reported vulnerabilities.

## Roadmap previews

Migration eleven applied to the isolated PostgreSQL database. `npm run typecheck`, `npm run lint` and the focused Vitest suites for the roadmap, task engine, original calendar and universal goals passed. Tests cover scheduling across two goals, cycle rejection, prerequisite enforcement, manual edits, omissions, stale plans, competing approval requests, single application and historical version retention.

[PR #11 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49738301097) passed the production build, 25 unit tests, 11 PostgreSQL integration tests, 34 browser cases and the audit with zero reported vulnerabilities. Both browser profiles took an open-ended goal through a revised proposal, approval, calendar booking, stopwatch and goal detail.

## Dashboard and analytics

`prisma migrate deploy` applied migration twelve on the isolated PostgreSQL database. `npm run typecheck`, `tsc --noEmit`, `npm run lint` and `vitest run tests/unit/analytics.test.ts tests/integration/analytics.test.ts` passed. The two tests verify weighted denominators, zero versus missing history, a 25-hour day in New York, midnight clipping, completed and cancelled focus, routine skips and cancellations, account isolation and agreement across the workspace, goal detail and analytics.

[PR #12 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49739767591) passed the production build, 26 unit tests, 12 PostgreSQL integration tests, 36 browser cases and an audit with zero reported vulnerabilities. Desktop and mobile both verified goal and subject analytics after a completed stopwatch session. They also verified dashboard quick add, task completion, a 30-day report, missing history and viewport width.

## Report measurements

A local `next build` and `npm run measure:local` passed all four performance cases on the dashboard baseline. After consolidating reward queries, `vitest run tests/integration/analytics.test.ts tests/integration/rewards.test.ts`, `npm run lint` and the local production build passed again. The local builds warned about an unrelated package lock in the parent Desktop folder, which Next.js ignored.

The follow-up `playwright test --config playwright.performance.config.ts dashboard.spec.ts` passed on both profiles against the isolated local database. The desktop overview had a 509.5 ms p95 navigation time to first byte. The complete baseline, follow-up and limits of this sample are in [PERFORMANCE.md](PERFORMANCE.md).

[PR #13 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50038634808) passed the build, 26 unit tests, 12 PostgreSQL integration tests, 36 browser cases and an audit with zero reported vulnerabilities.

## Optional challenges

`docker desktop start` and `docker compose up -d --wait db` restored the existing local database. Prisma validation and client generation succeeded. Migration thirteen applied to `levelup_test` and `prisma migrate status` reported the schema up to date. Initial type checking caught missing metric IDs in the nested insert. Each metric now receives a server-generated UUID.

After the UUID fix, `tsc --noEmit`, `npm run lint`, `next build` and `vitest run tests/unit/challenges.test.ts tests/integration/challenges.test.ts tests/integration/analytics.test.ts` passed. Four Vitest cases covered all tracker types, invalid values, retries, tenant isolation, leap-day milestones, preserving ordinary goals, concurrent schedule edits and topic reporting. The first `playwright test tests/e2e/challenges.spec.ts --workers=2 --reporter=list` run passed two personal cases and timed out on two exact label locators. The accessibility tree confirmed a combobox named Status. Selecting by role and name passed all four desktop and mobile cases on the same build.

The local development database was still at migration two. A private custom-format dump restored into a fresh rehearsal database with matching counts for migrations, users, accounts, settings and sessions. This was an empty development account set. A synthetic user and settings row were added only to the restored copy. Migrations three through thirteen then passed on that copy. The synthetic account retained its 135-minute budget and dark theme. This drill verifies local schema restoration and upgrade only.

After the successful rehearsal, guarded `prisma migrate deploy` and `prisma migrate status` completed against the development database `levelup` at `127.0.0.1:5432`. All thirteen migrations are current.

[PR #14 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50040655193) passed the production build, 28 unit tests, 13 database cases, 40 browser cases and an audit with zero reported vulnerabilities.

## Identity and accessibility

The local production build served the health and sign-in routes with HTTP 200. The owner confirmed successful sign-in, sign-out and repeat sign-in through Google on the local client. The database returned true for a verified Google link. No personal data was included in the report. CI continues to use synthetic credentials.

TypeScript and ESLint passed. The first local Playwright keyboard case matched a selected theme as well as a command. The test now checks the selected option inside the dialog. The initial automated audit passed. Rerunning `playwright test tests/e2e/accessibility.spec.ts` with a temporary loopback development configuration on port 3100 and `levelup_test` passed four of four tests. This kept the real sign-in server separate. Both desktop and mobile Chromium verified keyboard navigation, dialog dismissal, shortcut focus and page titles. The audit used axe-core WCAG A and AA rule tags through 2.2 on the light and dark overview, command dialog, workspace tools and a tablet-width challenge editor and overview. No automated violations were reported for those states. Manual assistive-technology review and other browser engines remain open.

[PR #15 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50042254763) passed the production build, 28 unit, 13 PostgreSQL and 44 browser tests. The dependency audit reported zero vulnerabilities.

## Personal plans and timeline migration

The initial SQL fixture statement had a date syntax error. After switching to make_date, a guarded migration drill in `levelup_test` compared a 30-day Job-Ready plan and a 60-day personal plan before and after `prisma migrate deploy`. Both kept their deadlines and first schedule versions. Migration 14 validates a positive duration for personal plans and retains the 30-day template rule before releasing the old constraint. Only the synthetic fixture was removed.

Eight focused Vitest files passed all 10 tests, covering date arithmetic, plan ownership, task linking, retries and existing planning workflows. On the first focused browser run 10 passed and 2 failed. Both failures came from matching the dates in history as well as the current goal. The assertion now verifies the current range and duration and also exercises removing a deadline.

`npm run lint` and `tsc --noEmit` passed. The isolated loopback rerun of `playwright test personal-plans.spec.ts challenges.spec.ts universal-goals.spec.ts planning.spec.ts` with the temporary development configuration passed 12/12 on desktop and mobile Chromium. The cases include a custom exam plan, leap day, out-of-range edits, persisted tasks, one-day creation, extension to fourteen days, removing a deadline, optional Job-Ready content, capacity warnings and overlap prevention.

[PR #16 verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50044710724) passed 30 unit, 14 PostgreSQL and 48 browser cases, production build and dependency audit with zero reported vulnerabilities. After merging, guarded `prisma migrate deploy` on loopback `levelup` applied migration 14 and `prisma migrate status` reported up to date.

## M10 · Account controls

A local privacy browser case timed out waiting for a download. A fresh synthetic session appeared to have been created in the future. A parameterized comparison of the raw PostgreSQL driver timestamp and its UTC form measured a 19,800-second difference on the UTC+05:30 host. The fixture now creates sessions through the application's Prisma adapter. The five-minute freshness window stayed unchanged. All four focused desktop privacy and CSP cases then passed. Focused Vitest ran three passing cases including an export with 101 tasks, two owners, nested records and synthetic credentials. A concurrent TypeScript check hit regenerating Next.js development types. Sequential Next.js type generation and compilation in the full suite passed.

`npm run verify` completed successfully against `levelup_test`. Formatting, lint, schema validation, type generation, strict type checking, all 35 unit and 15 PostgreSQL cases, migration status, production build and all 56 Chromium cases passed with no failures or skips. Both profiles exercised cancellation, download, stale tabs, revoked sessions and the CSP. The automated accessibility sweep included Data and privacy. `npm run verify:security` reported no selected credential matches and zero npm vulnerabilities.

[PR #17](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50130339485) passed clean install, 35 unit, 15 PostgreSQL, 56 browser tests, production build and audit. The staged local security check covered 205 tracked files and 30 browser assets. No selected credential patterns matched and npm reported zero vulnerabilities.

## 2026-12-18 · M11 recovery and configuration

`npm run db:rehearse` provisioned fresh local databases ending in 054903 and 054904. The first applied all 14 migrations. Seeding twice produced one 17-day plan and one task. A custom-format dump restored into the second database in one transaction. Prisma status was current. A read-only query verified the schedule, milestone, completion, goal snapshot and focus link. Source and destination matched 14 migrations, one goal version, one task, 10 XP, 600,000 ms of recorded focus, zero sessions and zero provider accounts. The entire exercise took 132,198 ms under concurrent local load. These data are synthetic. No production restore time is inferred.

`npm run test:staging` passed two configuration tests against a built artifact. The cases accepted a synthetic HTTPS configuration and rejected missing provider credentials, HTTP and the test database. The focused operations Vitest case confirmed a database outage emits a distinct incident ID without the sensitive exception. Remote TLS, alert delivery, provider consent and recovery on a staging host require environment access.

The first full M11 `npm run verify` on Windows passed formatting, lint, Prisma validation, type checking, 36 unit tests, migration status, 15 database tests, the production build and two staging configuration tests. Playwright completed 52/58 cases within the configured limits. Six desktop cases timed out. A serial `playwright test --last-failed --workers=1` passed the checklist, both personal-plan cases, planning and the preferences/sign-out case. The Job-Ready test reached the 30-second overall limit while filling the challenge title. With only the overall limit raised to 90 seconds the test reached the five-second heading assertion while the page still showed “Creating…”. The first temporary diagnostic setup combined two web server definitions and stopped before testing. The committed suite retains its original assertions and timeouts.

After correcting the temporary server configuration, the isolated Job-Ready desktop journey passed in about 90 seconds with a 150-second case limit and a 30-second assertion limit. It retained every assertion, including milestone edits, the tracker, topic coverage and an unchanged calendar. This is a diagnostic pass. It does not make the first local run green. Hosted verification uses the unchanged normal limits. The [performance report](PERFORMANCE.md) preserves measured contention and the earlier measurement harness failure.

### Clean hosted verification and local smoke test

[GitHub Actions run 50241006967](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50241006967) for `c3fad14` completed dependency installation with `npm ci`, formatting, lint, schema validation, type checks, the 14 migrations on a fresh PostgreSQL 18 service, production build and security verification. The production compiler reported 5.7 seconds. All 36 unit, 15 database, 2 staging and 58 browser cases passed. The browser suite completed in 56.2 seconds with no reported retries, failures or skips. This includes the desktop Job-Ready journey under the original time limits. The security script checked 218 tracked files and 30 browser assets and npm reported zero vulnerabilities. All six additional measurements passed in 2.1 minutes. See [the benchmark table](PERFORMANCE.md#isolated-production-benchmark-on-the-ci-runner).

A local `npm run start` used the configured loopback development database and Google client. HTTP smoke checks returned 200 for health, readiness and the Google sign-in page with CSP. An anonymous request to the workspace returned 307 to sign-in. Settings returned 401 and GET on the POST-only privacy route returned 405. The owner's earlier local OAuth confirmation is separate from this HTTP check. No hosted consent, external deployment or production restore was attempted.

## M12 · Local verification

Targeted Vitest cases passed for provider contract, quota, fallback, dependencies, planning and stale edits. The first browser sweep found tablet overflow. After narrowing the header, `npm run verify` passed 38 unit, 17 PostgreSQL, 2 staging and 60 Chromium tests plus build and static gates. Inspected rendered desktop and mobile routes using synthetic data. Provider tests used a simulated transport.

`npm run verify:security` first reported the Prisma CLI dependency mysql2 3.24.4. Pinning mysql2 3.27.0 cleared the audit. The secret scan and schema validation passed. No live model call, billing or release was performed.

## M13 · Local verification

The focused daily, analytics and account privacy PostgreSQL tests passed. Browser tests exercise a reminder, explicit offline note storage, completion after reconnect, note recovery, save and weekly review. See PERFORMANCE.md for the 500-task database comparison.

Local `npm run verify` passed 38 unit, 18 database, 2 staging and 62 browser cases, schema and migration checks, formatting, lint, types and production build. `npm run verify:security` scanned 243 tracked files and 32 browser assets and reported zero vulnerabilities. Rendered checks at 390, 768 and 1360 pixels found no document overflow. The phone preview exposed long step names in single-line fields. A follow-up adjusts the editors to wrap titles.

The wrapping editor passed both roadmap cases. The coach test then found an ambiguous implicit textarea label. Explicit label association fixed it. Both coach cases passed on the rebuilt app. Inspected the wrapped draft at phone width and rechecked all three viewport sizes.

## Render preview

Validated `render.yaml` against Render's published JSON schema and checked both Free plans, private database binding and generated auth secret. The Blueprint start command on local PostgreSQL 18 applied all 16 migrations to an empty preview and ran only `db:status` on restart. Both readiness checks returned 200. Chromium showed a working 390 px guest landing page without overflow. Anonymous workspace access redirected with 307. Render, Google OAuth and live AI still require connected accounts.

A clean checkout built with the Blueprint command without Google or AI credentials. Guest sign-in fallback and completion persistence after reload passed. Local `npm run verify` passed 38 unit, 18 database, 3 staging and 62 browser tests. `npm run verify:security` checked 245 tracked files and 32 browser assets and reported zero vulnerabilities.

## Netlify and Neon

`netlify build --offline --dry` detected the Next.js adapter. A direct local PostgreSQL connection to Neon was refused. The Neon connector replayed all 16 migrations in a transaction on a separate empty verification branch. The 87 statements succeeded, with 28 public tables, zero users and a successful schema probe. Provider sign-in and live AI require separate credentials.

The first hosted upload failed before schema initialization. The local Netlify build reproduced an exit code 2 with an unlinked production upload labelled `master`. The updated guard handles that label only for direct uploads. All six `npm run test:staging` cases passed, including rejection of linked non-main branches and previews. The isolated adapter rehearsal used synthetic credentials and skipped all remote database operations.

The next upload initialized all 16 migrations on Neon, but deployed no server or Edge Functions. The public health probe returned 404. Explicitly registering the Next.js adapter passed the isolated Netlify build with both handlers and a standalone server. Six staging checks and targeted lint passed. Database initialization has been turned off.

The deployed adapter supplied one server function and one edge function. Health and database readiness returned 200, and anonymous workspace access redirected with 307. Guest persistence passed once scripts loaded. An early submit during script loading navigated away without saving. A delayed-script test reproduced the issue. After disabling input until the browser reads storage, `npm run build` and all four targeted desktop and mobile guest checks passed.

## Sign-in and guest tasks

`npm run build` and focused Playwright guest checks passed. Both synthetic Google redirects passed after switching the test server from the unmigrated default database to `levelup_test`. Rendered checks at 320, 390 and 1360 px covered both provider states, guest return and task persistence. Mobile axe checks found no violations. Live Google consent requires owner credentials.
