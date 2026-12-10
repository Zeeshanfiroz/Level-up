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

M02 account boundary [run 48496110669](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48496110669): 16 unit, 3 integration and 10 browser tests passed. Formatting, lint, typecheck, two migrations, build and dependency audit passed. PR #2 merged. Local-auth browser and signed-in isolation tests are pending a new run.

Local-auth run 48496899249 stopped at Prettier in AccountSettingsForm. Both changes from the formatter's diagnostic diff were applied; subsequent checks await a fresh run.

Run [48497541422](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48497541422) passed formatting but failed ESLint on two internal window.location.assign calls. Both were replaced with Next.js router navigation and refresh after authentication changes. The zero-warning policy is unchanged. Subsequent checks remain pending.

Run [48498134964](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48498134964) passed formatting and lint but failed browser verification (12 passed, 1 failed, 1 flaky). Downloaded Playwright traces show HTTP 429 from sign-up and x-retry-after values of 3–9 seconds. The duplicate-email database log came from the intentional uniqueness test before browser execution. Auth tests now respect only explicit 429 retry advice with a bounded budget; the UI explains throttling, non-429 errors still fail immediately, and CI rejects flaky tests. No rate limit was relaxed. Reverification pending.

## Local Docker verification on 2026-12-10

The current main branch at 678b6e3 passed `npm run verify` against the healthy Compose PostgreSQL 18 container. Two migrations applied and Prisma reported the schema up to date. Prettier, ESLint, schema validation, type checking, 16 unit tests, 3 database integration tests, production build, and 10 desktop/mobile Playwright tests passed. `npm run verify:security` reported zero vulnerabilities. Hosted CI for this documentation update remains pending.

Run [48499059781](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48499059781) passed the signed-in API isolation test on both projects. The remaining mobile flow failed because the alert locator matched both the form error and the Next.js route announcer. Scoped the assertion to the main content without changing its expected text or retry policy. Integrated the latest main Docker verification documentation. Full rerun pending.
