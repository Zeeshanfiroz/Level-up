# API contracts

Existing GET /api/health returns a minimal liveness response. It is not database readiness. The Better Auth catch-all exposes existing authentication infrastructure; sign-up is disabled.

M01 guest tasks use browser storage only. No guest-to-account migration, XP or synchronization is implemented. Protected APIs must derive ownership from the session, validate inputs, bound queries and avoid leaking private records.

## Account settings

GET /api/account/settings returns the authenticated user's settings or defaults. PUT on the same route accepts a strict JSON object with timeZone, dailyMinutes and theme. It requires the configured same origin and a maximum 2 KiB body. The owner comes exclusively from the server session. Both methods return private, no-store responses. Errors use stable codes: 401 UNAUTHENTICATED, 403 FORBIDDEN_ORIGIN, 415 UNSUPPORTED_MEDIA_TYPE, 400 INVALID_SETTINGS, 503 SERVICE_UNAVAILABLE. Public login and account recovery remain pending.

Local development may explicitly enable Better Auth email/password routes using LEVELUP_LOCAL_AUTH=true on the loopback server only. Public access defaults to disabled. Login and logout use Better Auth's own client and session mechanisms; account settings are not exposed to guests.
