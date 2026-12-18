# API contracts

GET /api/health reports application liveness. Better Auth handles Google authorization, its callback and session revocation. The server uses fixed same-site return paths. See [Google sign-in](RUNBOOK.md#google-sign-in) for setup.

Guest tasks use browser storage. A signed-in user can explicitly copy them into their own workspace.

## Account settings

GET /api/account/settings returns the authenticated user's settings or defaults. PUT accepts a strict JSON object with timeZone, dailyMinutes and theme. It requires the configured same origin and a maximum 2 KiB body. The owner comes exclusively from the server session. Both methods return private, no-store responses. The error codes include 401 UNAUTHENTICATED, 403 FORBIDDEN_ORIGIN, 415 UNSUPPORTED_MEDIA_TYPE, 400 INVALID_SETTINGS and 503 SERVICE_UNAVAILABLE.

## Private tasks

`/workspace/tasks` uses the authenticated owner for every read and write. The list accepts optional `q` and `status` filters and returns up to 25 tasks per page, newest first. Title substring and category equality searches ignore case. Tag matching is exact. The next-page link carries a creation timestamp and UUID.

The task Server Action validates create, edit, complete, reopen, delete and bulk guest-import requests. Guest import creates open tasks and retains browser data. A repeated import skips an existing record with the same owner and guest ID. Explicitly deleting an imported record allows a future deliberate import to recreate it.

## Routine planner

`/workspace/routines` accepts a calendar date (`day`) and optional UUID cursor (`after`). It loads up to 20 owned routines with their latest schedule, the schedule in effect on that date, and that day's entry. Weekly intervals begin on Monday. Monthly schedules skip months without the anchor day. The routine retains its original time zone when an account changes preferences.

Authenticated Server Actions create or revise schedules and record dated progress. The server checks ownership, eligibility of the date, pause status and the target unit. An explicit correction overwrites the amount or disposition for the same occurrence. Zero reopens a completion. Skipped and cancelled occurrences retain separate states.

## Planning and focus

The server reads the owner from the session on every action. Goal, roadmap, schedule, focus and metric edits carry record IDs and revisions where applicable. The server rejects stale versions. Calendar blocks are checked for overlap and daily availability inside the booking transaction. A manual workload warning needs an explicit override. Approval validates a saved roadmap again before committing calendar changes. Completed focus time is calculated by the server. Individual observations and edits do not change the reward ledger directly.

## Account privacy

`POST /api/account/privacy` requires a same-origin JSON body of at most 2048 bytes and a session created within five minutes. The signed-in privacy page supplies a session-bound marker. Send `action` equal to `export` or `delete` and the marker. Deletion additionally requires `confirmation` equal to `DELETE`. No owner field is accepted. Requests have a per-process limit of five per session per minute.

Export returns a private, non-cacheable version 1 JSON attachment. A complete file has a profile and arrays for owned workspace collections. Treat an interrupted stream as a failed download. Delete returns `{"deleted":true}` and clears the session cookie. Failures include 400 for invalid commands, 401 for missing authentication, 403 for wrong origin or expired freshness, 409 for a replaced session, 415 for non-JSON, 429 for throttling and 503 for service failure. After a connection loss verify account status before retrying.

## Operational probes

`GET /api/health` reports process liveness. `GET /api/ready` returns 200 with `{"status":"ready"}` when the database accepts the schema probe. It returns 503 with `status` of `unavailable` and an incident ID on failure. Both responses disable caching. The probes expose no account data, schema names or exception text.
