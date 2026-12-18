# Roadmap

Universal planning and tracking are the current P0 priority. The 2026-12-16 product update supersedes earlier placement-first assumptions. P0 precedes P1. P2 requires explicit approval.

| Milestone | Acceptance criteria                                                 | Status                                                                                      |
| --------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| M00       | Inspect repository, dependencies, CI and requirements               | Local checkout and remote inspected                                                         |
| M01       | Landing, design tokens, guest workflow and browser checks           | Guest slice and manual theme controls implemented                                           |
| M02       | Account lifecycle, recovery, ownership and migrations               | Local Google consent, sign-out and repeat sign-in confirmed                                 |
| M03       | Persistent tasks, habits, recurrence and historical corrections     | Implemented including task and routine links to goals                                       |
| M04       | Universal goals, editable roadmaps, availability and shared budgets | Goals, previews and approval verified in PRs #10 and #11                                    |
| M05       | Transactional reward ledger, streaks and concurrency tests          | Task and routine XP, streaks, quests and personal rewards verified in PR #8                 |
| M06       | Persistent timer, history and actual duration by goal               | Timer and goal attribution verified in PRs #9 and #10                                       |
| M07       | Bounded real-data analytics and dashboard                           | Verified in PR #12. Local report benchmarks recorded                                        |
| M08       | Optional templates, editable challenges and trackers                | Verified in PR #14 and extended to custom personal timelines in PR #16                      |
| M09       | Keyboard, responsive layout, contrast and theme checks              | Verified in PR #15 on desktop, tablet width and mobile                                      |
| M10       | Security, export/deletion and regressions                           | Verified on desktop and mobile in PR #17                                                    |
| M11       | Reproducible staging build, recovery and approval                   | Local recovery and preflight verified. Hosted review and launch approval are separate gates |
| M12       | Offline PWA, conflict and reconnect checks                          | Deferred                                                                                    |
| M13       | Notifications and background jobs                                   | Deferred                                                                                    |
| M14       | Notes, coach and reviews                                            | Deferred                                                                                    |
| M15       | Protected admin, feedback and metrics                               | Deferred                                                                                    |
| M16       | Server-side entitlements                                            | Deferred                                                                                    |
| M17       | Independent performance and security review                         | Deferred                                                                                    |
| M18       | Release candidate and human approval                                | Deferred                                                                                    |

## Universal planning acceptance order

The December 17 M04 and M08 follow-up precedes the remaining release checks. Personal plans support inclusive date ranges or custom day counts. The 30, 60 and 90 day options are shortcuts. Dated tasks and milestones are user-defined. Preserve migration compatibility and template isolation.

1. Extend existing goals with optional deadlines, descriptions, lifecycle, priorities, configurable measures and historical records. Verify compatibility with pre-migration records.
2. Account for every booking against shared local-day capacity. Add availability windows and acyclic task dependencies. Test ordinary bookings, concurrent changes, edits, time-zone transitions and over-budget warnings.
3. Preview a feasible multi-goal roadmap, allow edits and regeneration, preserve edited work, track versions and require explicit approval. Verify stale-plan rejection and atomic application.
4. Connect actual focus durations to goals and analytics. Verify the complete journey from custom goal through approved schedule, completed focus session and measured progress. Finish dashboard, accessibility, security, recovery and release checks in dependency order.
5. Offer reusable schedules and optional challenge templates through explicit selection. Keep payment, community and additional infrastructure work outside the current scope.
