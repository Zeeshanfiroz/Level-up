# API contracts

GET /api/health reports application liveness. Better Auth handles Google authorization, its callback and session revocation. The server uses fixed same-site return paths. See [Google sign-in](RUNBOOK.md#google-sign-in) for setup.

Guest tasks use browser storage. A signed-in user can explicitly copy them into their own workspace.

## Account settings

GET /api/account/settings returns the authenticated user's settings or defaults. PUT accepts a strict JSON object with timeZone, dailyMinutes and theme. It requires the configured same origin and a maximum 2 KiB body. The owner comes exclusively from the server session. Both methods return private, no-store responses. The error codes include 401 UNAUTHENTICATED, 403 FORBIDDEN_ORIGIN, 415 UNSUPPORTED_MEDIA_TYPE, 400 INVALID_SETTINGS and 503 SERVICE_UNAVAILABLE.

## Private tasks

`/workspace/tasks` uses the authenticated owner for every read and write. The list accepts optional `q` and `status` filters and returns up to 25 tasks per page, newest first. Title substring and category equality searches ignore case. Tag matching is exact. The next-page link carries a creation timestamp and UUID.

The task Server Action validates create, edit, complete, reopen, delete and bulk guest-import requests. Guest import creates open tasks and retains browser data. A repeated import skips an existing record with the same owner and guest ID. Explicitly deleting an imported record allows a future deliberate import to recreate it.
