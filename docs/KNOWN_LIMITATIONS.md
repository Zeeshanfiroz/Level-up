# Known limitations

- A preview covers seven days and up to 100 steps. It checks up to 50 active goals, 100 open linked tasks, 50 prerequisites per task, and 500 calendar intervals. Larger inputs require narrowing the active plan. The history view shows the latest 12 versions. The planner leaves work unscheduled when a continuous slot cannot fit. Optional challenge schedules retain all revisions, with the latest 10 accessible for reuse. Individual slots must fit within a single local day. Tracker entries are paginated by 25 and DSA reports display the top 50 topics.
- The owner verified real Google consent and repeat sign-in locally. Hosted tests use a synthetic client. A deployed callback needs separate verification. Google handles identity recovery.
- Hosted CI runs on pull requests and main. The focus suite passed on desktop and mobile Chromium. Tablet-width emulation is covered for overview and template editing. Physical devices, manual screen-reader review and production-like load remain open.
- Timer alerts need an open tab and browser support. Sleep, permission settings and background throttling can suppress alerts. Completed focus sessions from before goal attribution remain unassigned because historical task links cannot be reconstructed reliably.
- Goal detail shows the latest 20 goal versions and 10 readings per metric. The database retains older observations. An opening snapshot records the migration date for an existing goal.
- Windows installations may require UAC approval, Docker first-run setup, or a restart. Actual outcomes will be recorded in SETUP_REPORT.md.
- The workspace is under OneDrive. Sync and Windows filesystem overhead may affect dependency installation and build performance.
- The standalone Codex CLI and desktop-bundled runtime have different versions. Existing CLI doctor warnings include sandbox provisioning and background-server state.
- Application CSP is enabled. Edge policy, TLS, distributed limits, monitoring and production backup retention need target-environment review. Private downloads use a 60-second transaction and buffer the file in the browser.

- Guest tasks are browser-local. Concurrent tab writes may lose edits. The account import preserves the original guest copy. Offline synchronization remains pending.

- Reports show rolling seven and thirty day periods. Corrected task and routine data and current calendar edits can change previous totals. Plan versions preserve the original approved schedule separately. Goal detail and aggregate reports credit elapsed time on the local finish date. A long session crossing midnight is counted on that one day.

- Plan creation accepts up to 100 milestones and 100 tasks in one submission. Add more from goal details. Personal timelines use supported civil dates from 1900 through 9998. Shortening a saved plan requires moving any affected dated work into range first.

- This Windows checkout experienced heavy local contention during M11. The default browser suite timed out in six desktop cases and required retesting. Local and hosted performance numbers describe their respective test machines. Off-host recovery, real-user latency and manual accessibility review remain unverified.
