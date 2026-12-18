# Threat model

The guest browser, authenticated user, Google identity provider, Next.js server, database and CI worker are separate trust boundaries. Each authenticated identity owns one private workspace. Request IDs, dates, record references, local storage and client-side clocks are untrusted.

| Risk                                          | Current control                                                                                       | Remaining work                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Secret exposure through Git or client bundles | Ignored environment files, random local credentials, server-only modules                              | History scanning and deployment secret storage review                |
| Database exposure                             | Loopback-only PostgreSQL port and password authentication                                             | Production network design and least-privilege database role          |
| SQL injection and inconsistent writes         | Typed validation, parameterized queries, constraints, transactions and revision checks                | Review every new mutation and migration                              |
| Session abuse and account takeover            | Better Auth, Google OAuth, trusted origin and session checks                                          | Deployment callback verification and production rate limiting        |
| Cross-account access                          | Session-scoped reads, owner filters on writes, tenant-aware links and cross-account tests             | Review new export collections and nested relations                   |
| Duplicate awards and forged time              | Server timestamps, one open session per owner, row locks, ledger uniqueness and compensating entries  | Monitor abnormal activity with aggregate data                        |
| Concurrent or stale plan edits                | Owner lock, version and planning input comparison, approval-time ownership, budget and overlap checks | Exercise changing data during staging load tests                     |
| Sensitive planning data                       | Owner-scoped goal history, private notes, synthetic browser sessions with restricted artifacts        | Approve retention and reconcile deletions on backup restore          |
| Browser misuse                                | Per-response CSP nonce, frame denial, MIME and origin checks                                          | Verify CSP, HTTPS, HSTS and trusted forwarding at the edge           |
| Dependency compromise                         | Exact lockfile, npm audit, minimal packages                                                           | Dependency update policy and release review                          |
| CI privilege misuse                           | Read-only token, disabled checkout credential persistence, disposable database                        | Review branch protection and dependency changes                      |
| Data loss                                     | Reviewed migrations, persistent local volume and populated restore exercise                           | Off-host encrypted backups, retention and target recovery objectives |

Production deployment requires human approval and completion of RELEASE_CHECKLIST.md.

## Private reports

Dashboard and report queries use a session-derived owner for every aggregate and relation. Only a fixed seven or thirty day period is selectable. Presentation excludes notes, OAuth data and other accounts. Analytics tests seed a second owner and check that tasks and subjects stay isolated. A single repeatable-read transaction includes both the activity report and its reward summary.

## Template and journal boundaries

The server checks the goal owner before reading schedule history or adding practice entries. Only an explicitly chosen Job-Ready goal accepts specialized activity. A practice entry cannot predate the goal or be in the future. A stale revision cannot replace a newer saved schedule. Challenge creation, edits and practice history use bounded inputs. User-provided text is rendered as text. Journal updates never grant rewards or change timer sessions.
