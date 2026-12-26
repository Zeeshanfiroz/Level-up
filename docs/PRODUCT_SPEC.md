# LevelUp product specification

The universal planning requirements below reflect the product owner's update on 2026-12-16. They take precedence over earlier placement-specific assumptions in the [original 31-section requirements](PRODUCT_REQUIREMENTS.txt). The remaining requirements and release gates still apply.

LevelUp helps people turn goals into daily missions. A person can work towards several outcomes at once, including open-ended goals. New accounts begin with their own choices. Choosing the 30-Day Job-Ready Challenge explicitly adds an optional template. A general workspace starts without a study schedule, profession, personal routine or placement targets.

## Universal Dynamic Goal Management

The 2026-12-17 update makes a personal plan the primary guided path. People can plan for any outcome, including exams, learning, fitness and projects. Choose a positive whole number of days or a start and end date. Both endpoints count. The 30, 60 and 90 day shortcuts are optional. Personal milestones and tasks are editable within the selected timeline. Date changes must preserve edits and surface out-of-range work before saving. Keep open-ended goals available and load Job-Ready content only through explicit template selection.

- A goal has a title, description, start date, optional deadline, priority and lifecycle. Users can draft, activate, pause, resume, complete, cancel, archive or reopen their goals. Only active goals within their date range participate in new suggestions. Preserve existing goals, links, milestones, deadlines and completion history through migrations.
- Support measurable outcomes with user-defined units and targets, dated observations, milestone progress, task completion and actual focus time. Show what each measure counts. Retain history when a target changes. Completion remains a deliberate user choice.
- Use the user's local time zone, available windows, shared daily capacity, existing calendar commitments, estimated work, prerequisites and optional per-goal targets. Several goals draw from one time budget. Reject circular task dependencies. Explain blocked or unscheduled work. Warn on an ordinary booking that exceeds available time even if no other block overlaps. Allow a deliberate manual override of a workload warning while preventing double bookings.
- Generate a suggested roadmap and editable schedule preview. Users can revise the sequence, dates, times and content, omit work or regenerate. Keep user edits and existing commitments. Use observed durations when adapting estimates. Show the proposed impact before adding anything to the calendar.
- Require explicit approval by default for every adaptive replan. Recheck ownership, capacity, dependencies and conflicts at acceptance. Stale or conflicting plans must leave the calendar intact. Version previews, approvals and changes so earlier decisions and actual results can be reviewed.
- A persistent timer supports task and goal attribution. Record actual active time once, excluding pauses, breaks and cancellations. Show planned versus recorded work by goal and period. Preserve past attribution after task relinking. Validate the complete experience with concurrent, cross-account, time-zone, historical and browser tests.

P0 also includes landing, authentication, onboarding, tasks and habits, recurrence, calendar, transactional XP and streaks, a real-data dashboard, responsive UI, export and deletion, testing, security review and deployment configuration. Reusable schedules and optional challenges build on the universal planner. The Job-Ready Challenge is an opt-in example with editable milestones, trackers and times. Universal planning and tracking must work end to end before extending templates or adding unrelated features.

## Approved AI-first experience

The following scope supersedes the earlier deferrals for coaching, notes, reminders, weekly review and limited offline use. Preserve the verified foundation, private workspaces, manual tools, exports and accessibility.

- Today shows ready tasks with one-click completion, the local timeline and focus. Planner brings together goals, tasks, routines, availability and the calendar. AI Coach asks goal-specific questions and proposes editable work. Progress compares actual time and completion with the plan. Settings live in the profile menu. Rewards are optional.
- Collect constraints, a deadline and an optional custom metric. Show the steps and estimates before creating any goal or tasks. Preview seven days of work across goals with availability, shared capacity, breaks, deadlines and dependencies. Allow conversational and manual edits. Only explicit approval may change the calendar. Preserve existing bookings and reject stale previews.
- Use real progress to suggest adjustments. The coach can recommend changes but cannot execute actions. Use an opt-in server-only provider with bounded costs, validated JSON and a deterministic local fallback. Never enable billing or publish credentials.
- Then support lightweight notes, reminders, a weekly review and useful offline work with visible reconnect and conflict handling. Keep private data out of public caches. Defer payments, community and nonessential administration. No paid services, production migration or public deployment without approval.

Follow the milestone acceptance criteria in ROADMAP.md and the verification and approval rules in AGENTS.md. M01 is a limited local guest preview, not a release candidate.
