# API contracts

Existing GET /api/health returns a minimal liveness response. It is not database readiness. The Better Auth catch-all exposes existing authentication infrastructure; sign-up is disabled.

M01 guest tasks use browser storage only. No account API, XP or synchronization is implemented. Protected APIs must derive ownership from the session, validate inputs, bound queries and avoid leaking private records.
