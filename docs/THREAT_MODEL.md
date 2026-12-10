# Threat model

Scope covers the local development foundation. Product-specific roles and trust boundaries are PENDING.

| Risk                                          | Current control                                                           | Remaining work                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Secret exposure through Git or client bundles | Ignored environment files, random local credentials, server-only modules  | Secret scanning and deployment secret storage review           |
| Database exposure                             | Loopback-only PostgreSQL port and password authentication                 | Production network design and least-privilege database role    |
| SQL injection and inconsistent writes         | Prisma parameterization, constraints, transactions                        | Validate and authorize every future business operation         |
| Session abuse and account takeover            | Established auth library, trusted origin, enabled rate limiting           | Providers, verification, recovery, MFA, and distributed limits |
| Cross-tenant access                           | Product data access is pending                                            | Define and test ownership and tenant isolation                 |
| Browser misuse                                | Frame denial, MIME sniffing protection, referrer and permissions policies | Deployment-specific CSP, HTTPS, HSTS, and CSRF journey tests   |
| Dependency compromise                         | Exact lockfile, npm audit, minimal packages                               | Dependency update policy and release review                    |
| CI privilege misuse                           | Read-only token, disabled checkout credential persistence                 | Hosted workflow execution and branch protection after approval |
| Data loss                                     | Reviewed migrations and persistent local volume                           | Backups, restoration tests, retention, and recovery objectives |

Production deployment requires human approval and completion of RELEASE_CHECKLIST.md.
