# Progress

## 2026-12-09

- Inspected the empty repository and existing origin on main.
- Inspected system tools, Codex configuration, model availability, and official documentation.
- Backed up Codex configuration and configured GPT-6.2 Astra with High reasoning, workspace-write sandbox, on-request approvals, and Goals. Created an Extra High CLI profile.
- Received permission to install Docker Desktop and update Node.js LTS. Installation verification is in progress.
- Created the Next.js, TypeScript, Tailwind, shadcn/ui, Prisma, Better Auth, and Zod foundation.
- Added unit, PostgreSQL integration, and Playwright browser checks plus GitHub Actions.
- Generated ignored local credentials without printing them.

The subsequent verification outcomes are recorded below and in TEST_REPORT.md.

## 2026-12-10

- Migration applied to local PostgreSQL 18.7 and schema status verified.
- Unit tests passed 8 of 8, integration tests passed 2 of 2.
- Fixed the PostCSS lint warning. ESLint passed with zero warnings.
- Production build passed. Playwright passed 6 of 6 desktop and mobile tests.
- Security audit found zero vulnerabilities.
- Docker Desktop installation remains with the user after Windows component store error 14098.

## M01 development branch

- Inspected remote baseline and confirmed its hosted CI succeeded.
- Recorded product requirements and implemented limited guest task workflows and landing page without changing dependencies or migrations.
- Standalone task domain tests for the prepared patch: five passed; strict domain TypeScript check passed. Full branch verification awaits hosted CI.
- Local clone and registry DNS are unavailable; local Node 22 does not meet the repository engine requirement. Main branch and production deployment remain untouched.

- First M01 hosted verification stopped at formatting. Corrected the flagged files without disabling or changing verification gates. Awaiting a fresh run.

## M01 verified and merged

- Hosted CI run 48495359479 passed all mandatory checks, including 13 unit, 2 database and 8 browser tests. Dependency audit reported zero vulnerabilities.
- PR #1 merged at 0b7b899 after verifying the head and base. Limited guest preview is verified; manual theme controls and full accessibility review remain pending.

## M02 account boundary

- Added account-owned settings model and migration, strict validation, session-protected read/write API and tests. No public sign-up or external identity provider is enabled yet. Hosted verification is pending.

## Docker Desktop verification

- Docker Desktop 4.102.0 is installed and the Linux engine responds with Docker Engine 29.10.1. Compose v5.8.1 is available.
- PostgreSQL 18 started through Compose and passed its health check on loopback port 5432.
- The current main branch passed `npm run verify` against the container. Two migrations applied, 16 unit tests, 3 integration tests, the production build, and 10 desktop/mobile Playwright tests passed. `npm run verify:security` reported zero vulnerabilities.

## Private workspace and account tasks

- The user selected Google as the identity provider and a private workspace per user. Added provider hand-off, server-side session checks, sign-out, planning preferences, and system/light/dark themes.
- Added persistent task creation, edit, deletion, completion and undo, due dates, estimates, priorities, categories, tags and bounded search. Explicit guest import copies tasks as open and preserves the originals.
- Added isolated local verification against `levelup_test`. All three committed migrations applied to a new database. The first task integration run found a wildcard in a category search could match unrelated titles. The correction escapes wildcards for both search branches.
- Live Google consent requires operator-owned OAuth credentials. Verification results are tracked in TEST_REPORT.md. Recurrence, habits, historical corrections and the other open P0 milestones remain in ROADMAP.md.

## Routine schedules and historical corrections

PR #4 merged at `c9d553d`. Its [pull request verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48532537388) and [main branch verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48533126983) succeeded.

The private workspace now supports daily, weekly and monthly schedules, rest weekdays, pause and resume, completion/quantity/minute targets and dated corrections. Edits to active schedules take effect the following day in the routine's time zone. An existing entry continues to use its original target. The shared workspace navigation exposes tasks and routines on mobile and desktop.

[PR #5](https://github.com/Zeeshanfiroz/Level-up/pull/5) merged at `6e56ee6` after [CI passed](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48593082702).

## Task checklists and carryover

Users can add, complete, reopen and remove subtasks. An overdue open task offers **Move to today**, using the account time zone. The operation checks the due date the user saw to preserve a concurrent reschedule.

[PR #6](https://github.com/Zeeshanfiroz/Level-up/pull/6) merged at `6ca5398` after [CI passed](https://github.com/Zeeshanfiroz/Level-up/actions/runs/48594296901).

## Goals and calendar

Added goal date ranges, daily and weekly time targets, milestones, progress tracking and links to owned tasks and routines. The daily, weekly and monthly planner displays due tasks, milestones and time blocks. Concurrent bookings serialize per user. An overlapping request can suggest a free slot that fits the daily budget. The user chooses whether to reschedule. The first authenticated API and landing page measurements are in PERFORMANCE.md.

The hosted formatting check identified one unformatted expression in goal details. After correction the [full verification workflow passed](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49073315728). [Planner PR #7](https://github.com/Zeeshanfiroz/Level-up/pull/7) merged at `1a65703`.

## XP, streaks and personal rewards

Tasks and dated routine completions update a transactional XP ledger. The rewards page shows levels, activity streaks, recovery days, a first-completion achievement, daily and weekly quests, personal records and claimable personal rewards. Signed-in users can undo a completion and see the offset in their history. Focus-session rewards depend on the persistent timer in M06.

[PR #8](https://github.com/Zeeshanfiroz/Level-up/pull/8) merged at `b5637c4` after [full verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49733332576).

## Focus sessions

The private focus page supports a 25-minute Pomodoro, a custom countdown and a stopwatch. Users can link a task, track time by subject, pause, resume, record distractions, cancel or finish. Completion starts the selected break. The timer uses server timestamps and retained elapsed time. Other tabs refresh on changes. Visible pages also refresh every 30 seconds and after reconnecting. A stale update requires the user to review the current timer.

The chime and browser notification controls are opt-in per tab. They require an open tab, supported APIs and browser permission for notifications. Background throttling, suspended tabs, muted audio and OS notification settings may delay or suppress alerts. The stored session survives tab closure. A countdown stops accruing time at its target and waits for explicit completion.

[PR #9](https://github.com/Zeeshanfiroz/Level-up/pull/9) merged at `e820ede` after [hosted verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49734606792).

## Universal Dynamic Goal Management

The product owner prioritized universal planning on 2026-12-16. The specification and roadmap now make Job-Ready an optional template. The first extension adds open-ended goals, lifecycle, descriptions, priority, dated measures, revision history and shared daily booking warnings. Focus sessions capture the goal at start. Progress compares completed active duration with planned time across seven local dates. Availability, task prerequisites, editable suggestions and plan approval history are the next dependency.

[PR #10](https://github.com/Zeeshanfiroz/Level-up/pull/10) merged at `e9af9f3` after [hosted verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49736466308).

## Editable suggestions and explicit approval

The roadmap builds a seven-day preview from weekly availability, open work, prerequisites, time estimates and shared capacity. Users can edit or omit steps, save drafts, regenerate while keeping edits and review previous versions. Only an accepted version adds blocks to the calendar. Existing bookings stay in place. The next gate verifies a new goal through an approved schedule and measured focus time.

[PR #11](https://github.com/Zeeshanfiroz/Level-up/pull/11) merged at `28eda9c` after [hosted verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49738301097).

## Dashboard and personal analytics

Overview combines the day's ready work, schedule, recent achievements, active goals, XP, streaks, pending routine missions and weekly activity. Quick add creates a task due today. The seven and thirty day reports compare calendar time to recorded focus by date and goal. They include a subject breakdown, current milestone counts, completion, consistency, XP, recovery days, personal records and a seven-day review. The next gate extends the roadmap journey through the report on mobile and desktop. The optional template follows that gate.

[PR #12](https://github.com/Zeeshanfiroz/Level-up/pull/12) merged at `04367fc`. [CI](https://github.com/Zeeshanfiroz/Level-up/actions/runs/49739767591) completed the full journey from a new goal through the recorded time by subject and goal.

## Report measurement and consistency

The performance suite now measures authenticated pages as well as the settings API and landing page. Each report reads just the required reward summary in the same transaction as its activity. The overview also reads up to three achievements. The rewards page retains its full history and reward management controls. See [performance measurements](PERFORMANCE.md).

[PR #13](https://github.com/Zeeshanfiroz/Level-up/pull/13) merged at `ac13d5d` after [hosted checks](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50038634808).

## 2026-12-17 · Optional challenges

Goals now link to an optional challenge builder. Personal plans can last 30, 60 or 90 days. Only selecting Job-Ready loads the 30-day software preparation plan, ten editable targets, six example time slots and eight practice trackers. Creating a challenge leaves existing goals, availability, bookings and daily budget unchanged. Dated goals and milestones use the selected start. Reuse saved schedules by previewing a chosen date and explicitly booking individual blocks.

The December 17 local restore drill verified a migration-two dump before applying the eleven pending migrations to the loopback development database. `prisma migrate status` now reports all thirteen there and in `levelup_test`. No production operation was performed.

[PR #14](https://github.com/Zeeshanfiroz/Level-up/pull/14) merged at `6d2ac04` after [hosted verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50040655193).

## Local identity check and accessible navigation

On December 17 the owner confirmed two successful sign-ins through the real Google client with a sign-out in between. A local existence check confirmed a verified provider link without printing account data. The callback returned to the private workspace.

The workspace now includes current-page navigation, a scrollable mobile strip, a command dialog, page-specific titles and loading, error and unavailable states. Use Ctrl or Command plus K, filter the list, move with the arrow keys, press Enter to open or Escape to restore focus. The task and preferences commands take users directly to the relevant fields.

[PR #15](https://github.com/Zeeshanfiroz/Level-up/pull/15) merged at `c8ddd63` after [CI](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50042254763).

## Personal plans and inclusive timelines

December 17 · M04 and M08 follow-up. The Goals page and command menu now lead directly to a blank personal plan. Choose dates or enter a whole number of days. The date picker and duration stay in sync, including leap days and one-day plans. Enter custom milestones and tasks with a day number and a visible date. Shortening a draft keeps edits and flags invalid days. Opening the separate template chooser allows explicit selection of Job-Ready.

The same timeline controls support edits and open-ended goals. Existing tasks remain accessible in My tasks, and a goal can receive additional dated tasks after creation. Calendar bookings still require explicit action. The next gates are hosted regression verification, privacy controls and release preparation.

[PR #16](https://github.com/Zeeshanfiroz/Level-up/pull/16) merged at `4dc0239`. The [hosted run](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50044710724) is green. Migration 14 is current in both loopback databases.

## M10 · Account privacy and regression tests

Data and privacy supports JSON export and explicit account deletion after a recent sign-in. Markers bind actions to the displayed session. The browser fixture uses the application's Prisma adapter and an isolated database. A per-response script nonce, origin validation, request limits and a restricted public auth route protect the workspace. The [security review](SECURITY.md) documents retention and deployment controls. Only synthetic accounts were deleted.

The complete local suite passed after correcting the test fixture. Hosted verification and M11 release preparation follow.

[PR #17](https://github.com/Zeeshanfiroz/Level-up/pull/17) passed [hosted verification](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50130339485) and merged at `0be6bea` after approval.

## M11 · Recovery and operations

The staging start command validates runtime configuration before binding to loopback. Readiness checks database access. Incident logs omit input and exception text. The [runbook](RUNBOOK.md) includes a synthetic restore drill, deployment boundaries, alert proposals and rollback steps. The [developer guide](PROJECT_GUIDE.md) follows a goal from planning through focus and reporting.

Local M11 checks passed through staging preflight. The Windows browser run timed out in six desktop cases. Five passed on serial retry and one passed with longer diagnostic waits. A clean hosted run using the standard timeouts, plus the requested performance suite, is the next merge gate. See [the P0 review](BETA_REVIEW.md).

### Verified M11 application revision

[GitHub Actions run 50241006967](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50241006967) passed for `c3fad14` on [PR #18](https://github.com/Zeeshanfiroz/Level-up/pull/18). All 58 Chromium cases passed under the normal configuration, including the six Windows timeout cases. All six measurements passed. The [performance report](PERFORMANCE.md) records the CI values and the slower Windows run separately.

The P0 application is ready for human beta review. No public deployment, paid provisioning or production database changes were made. The target-environment and launch decisions remain open in [the checklist](RELEASE_CHECKLIST.md). P1 and P2 remain deferred.

## M12 · Four sections and coached planning

Today, Planner, AI Coach and Progress retain the private tools and the manual workflow. Profile contains settings. Goal creation and calendar changes require separate approval. The coach defaults to local suggestions. Approved providers require server configuration and user opt-in. The planner enforces due dates and breaks and can replan future task bookings in place. See the runbook for operating limits.

## M13 · Daily tools

Today supports a daily note, optional booking reminders and reconnect review for pending completions. Progress combines weekly review, notes and coach suggestions. The runbook describes tab lifetime, browser permissions and conflict handling. Saved notes use owner-scoped revisions and participate in export and account deletion.

## Render preview

Added a free web and private PostgreSQL Blueprint, guarded startup and optional free-only AI. Local startup and restart passed. Hosted provisioning needs a connected Render workspace. Google sign-in and remote coaching need separate server credentials. See the [runbook](RUNBOOK.md#free-render-preview).

## Netlify and Neon

Selected Netlify Free and Neon Free for the hosted app. Created the projects and configured production secrets. The application uses the assigned HTTPS address, a small TLS connection pool and optional free-only AI. Verify releases with the [runbook](RUNBOOK.md#netlify-and-neon).

[LevelUp on Netlify](https://levelup-zeeshanfiroz.netlify.app) is live with Neon PostgreSQL. Guest tasks use local storage. The guest editor waits for browser storage before accepting input. Private sign-in and remote AI still need provider credentials. Use a verified main revision for subsequent uploads.

## Sign-in and guest tasks

Home and Guest now show Sign in in the header. Visitors can add a suggested task in one tap and return to it from the sign-in screen. Enable Google by registering the hosted callback and saving both Google credentials in Netlify before the next deploy.
