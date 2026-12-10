# ADR 0001: Limited guest preview

Status: proposed, awaiting full application verification.

Reuse the existing stack and lockfile. Guest tasks use versioned local storage for exploration only; future account data is server-authoritative. No guest XP, account migration, cloud sync or offline PWA is claimed. Concurrent tab edits can conflict. Invalid stored data is rejected rather than silently overwritten. System theme follows OS preference; manual theme controls remain pending.
