# LevelUp for developers

Start with the [setup commands](../README.md), [product scope](PRODUCT_SPEC.md), [data model](DATA_MODEL.md) and [operational runbook](RUNBOOK.md). Use a development branch, a local application database and an isolated test database. Keep staging credentials separate.

## What the application does

A person can break a goal into work they can fit into a week. A student might choose an exam date, add algebra and physics milestones, and set aside 45 minutes after school. A second goal competes for the same 45 minutes. When there is insufficient time, the planner explains the shortfall. Only approving a preview creates bookings. Starting and finishing a focus session records what actually happened.

## Walk through the code

1. Follow the guided editor from `src/features/challenges/builder.tsx` to `src/server/challenges.ts`. The date helpers use civil dates. A database transaction creates the goal, tasks, milestones and first reusable schedule together. The specialized template is opt-in.
2. Follow the authenticated planning actions into `src/server/roadmap-context.ts` and `src/features/roadmap`. The scheduler shares capacity across goals. Version and context checks protect the gap between preview and acceptance. Existing commitments occupy time before suggestions.
3. Compare a task completion with a focus session. A PostgreSQL trigger records the corresponding reward. Undo creates an offset. The timer uses server timestamps, a revision and a database rule limiting open sessions. It captures the goal at start so moving a task later cannot rewrite the report.
4. Follow `src/server/analytics.ts` to see how local dates, booked intervals and finished sessions become a report. A single database snapshot keeps counters consistent as users edit data. The rolling window keeps reads bounded.
5. Trace an export from the privacy page through the authenticated route to `src/server/account-export.ts`. Review the owner filter and the profile allowlist whenever adding a table. A test should include two unrelated accounts and an interrupted or stale action.

## Design trade-offs to discuss

Server Components keep privileged reads on the server. A client component owns only the parts that require interaction, such as editing a draft, navigating by keyboard or updating the visible timer. PostgreSQL row locks serialize competing writes per owner and let different owners work independently. This simplifies correctness for a personal workspace. The corresponding trade-off is contention if one account starts many writes at once.

The planner uses a bounded, deterministic schedule. It prioritizes work, respects prerequisites and looks for continuous openings. It can leave a task unscheduled even when a different combination would fit. An editable preview makes the trade-off visible. For a performance investigation, reproduce the dataset in [the measurement report](PERFORMANCE.md) before changing query structure or adding a cache.

## Demonstration

Use a disposable signed-in account. Create a personal plan, add a prerequisite, choose availability and compare the preview with the calendar before and after approval. Run a stopwatch against a linked task, pause it, refresh and finish. Compare the recorded time with the planned time. Complete and reopen a task to show the ledger correction. Show how a second account sees a separate workspace. Use the automated privacy tests for destructive operations.
