# Architecture

## Foundation

LevelUp uses Next.js App Router with React and strict TypeScript. Server Components are the default. Tailwind CSS supplies styling and source-owned shadcn/ui primitives live in src/components/ui.

PostgreSQL stores persistent data. Prisma v7 uses the PostgreSQL driver adapter and a generated client. Better Auth supplies session and provider infrastructure. Zod validates server environment configuration.

Prisma v7 was selected because Better Auth's Prisma adapter currently supports that major. TypeScript 5.9 is within the supported Next.js tooling range. Exact installed dependency versions are recorded in package-lock.json.

## Boundaries

| Path              | Responsibility                                                      |
| ----------------- | ------------------------------------------------------------------- |
| src/app           | Routing, layouts, pages, HTTP adapters                              |
| src/components/ui | Reusable accessible UI primitives                                   |
| src/lib           | Shared pure utilities                                               |
| src/server        | Server-only environment, authentication, database                   |
| src/features      | Guest, account, task, routine, planning, reward and focus workflows |
| prisma            | Schema and reviewed SQL migration history                           |
| tests/unit        | Component interaction and validation                                |
| tests/integration | Real PostgreSQL constraints and transactions                        |
| tests/e2e         | Production-server browser and HTTP verification                     |

## Data and authentication

Better Auth owns User, Session, Account and Verification. A user is the owner boundary for settings, tasks, routines, goals, bookings, rewards and focus sessions. Server Actions validate the submitted fields and obtain the owner from the authenticated session. A subordinate record such as a milestone or metric inherits ownership through its goal. Composite foreign keys protect goal links across accounts.

Database and auth clients initialize lazily, allowing builds without live database access. Server modules reject imports into client bundles. The pool is bounded to ten connections per application process.

The approved beta identity provider is Google. Better Auth manages OAuth state, callback processing, session cookies and sign-out. Each identity owns a private workspace. Email verification and account recovery use the Google account. OAuth client configuration is optional for guest-only installations. The server derives the settings owner from the session and encrypts stored OAuth tokens. Test-only session helpers live in the browser test suite.

## Local infrastructure and delivery

Docker Compose runs PostgreSQL 18 with loopback-only port publishing and a persistent volume. Credentials come from ignored .env. The local Next.js server also binds to loopback.

GitHub Actions runs the locked install, verification suite and audit on pull requests and main. Each job uses disposable PostgreSQL and Chromium. Production hosting, TLS, CSP, distributed rate limiting, backups and observability remain release gates.

References are the official [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation), [Better Auth Prisma adapter guide](https://better-auth.com/docs/adapters/prisma), and [shadcn/ui Next.js guide](https://ui.shadcn.com/docs/installation/next).

## M01 guest preview

The guest route stores validated tasks in browser local storage. Signed-in users can copy those records as open tasks. An owner and guest ID identify each import and allow safe retries.

## Planning and measurement

Goal status and priority are independent of the optional deadline. A database trigger records a snapshot with every goal revision. Milestones, tasks and dated metric readings are separate records. Each reading stores its target at the time of entry. The calendar stores UTC instants and converts local dates using the account time zone. Booking writes lock the account, reject overlaps, and calculate total daily occupancy across goals before accepting a workload override.

Routine schedules use effective dates. Database triggers tie task and routine XP to the underlying write. A correction appends an offset. Focus sessions use a partial unique index, server timestamps, row locks and revision checks. The task's goal or an explicitly chosen goal is captured when a session starts. Only completed active duration contributes to goal totals. The seven-day query clips calendar blocks at local midnight and assigns active time to the session's finish day.

## Suggested roadmaps

The scheduler reads active goals in priority and deadline order, then rotates across goals. It gives task estimates precedence over the mean completed focus duration for that goal in the prior 28 days. An inferred estimate rounds up to five minutes within a 5–120 minute range. Without history, the initial suggestion is 30 minutes, shortened for a smaller daily goal. Open milestones supply steps for goals without outstanding tasks. A goal without either can start with a planning block.

Weekly availability and existing calendar commitments constrain a seven-day draft. A partial schedule lists work that cannot fit. The user can edit, omit, regenerate, discard or explicitly approve. The server compares the latest version and a digest of the planning inputs, then validates order, daily and weekly capacity, local clock transitions and overlap again. A single account-locked transaction inserts the blocks and approval version. Regeneration retains edited steps and omissions. Approved bookings become occupied intervals for subsequent previews.

## Dashboard and analytics

Private Server Components obtain the owner from the session and the zone from saved settings. PostgreSQL computes seven or thirty civil dates within one repeatable-read transaction. Routine schedule versions intersecting that interval are processed 100 at a time by the same recurrence logic as the routine editor. Task due dates and completion timestamps have separate owner-first indexes. Rewards use the existing all-time ledger aggregate. No cross-user cache or external analytics service receives this data. See [metric definitions](DATA_MODEL.md#personal-analytics).

## Optional templates

A challenge extends a standard goal. The builder saves milestones, targets and the first schedule version in one transaction. Reusing a saved block calls the existing calendar action, including overlap protection and capacity warnings. Template editing has no calendar side effects. Job-Ready tracker fields are validated by activity type. Tracker minutes, goal observations and completed focus are separate so self-reports cannot double count timer activity or grant XP.

## Personal plans

A personal plan uses the same goal and challenge relations without loading template content. Duration counts both civil dates. The author can edit the start, end or duration and see the resulting dates before saving. The server derives due dates from validated, one-based day numbers and creates tasks, milestones, targets and schedule version one atomically. An account row lock serializes goal range edits with linking, carrying and rescheduling dated tasks. A conflicting range change leaves the saved plan intact. The current goal dates drive the UI even after a deadline is removed.

## Private account controls and document rendering

Next.js Proxy supplies a new script nonce for each page response. The root layout awaits a request before rendering, including for public pages. The privacy screen identifies the account and passes a one-way session marker to the controls. A same-origin route rechecks authentication and session age before streaming an owner-scoped snapshot or calling the server-side account deletion API. The public authentication route exposes a limited set of paths. See the [security review](SECURITY.md).
