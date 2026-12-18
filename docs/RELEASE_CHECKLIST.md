# Beta release checklist

Use the [P0 evidence map](BETA_REVIEW.md) and [test report](TEST_REPORT.md) to identify which revision and environment were checked. A green PR allows review and merge. Public release has additional gates.

## Application evidence

- [x] Product scope and implementation order reflect universal goal planning and optional templates.
- [x] Local Google sign-in, sign-out and repeat sign-in were confirmed by the owner. Automated tests exercise handoff and synthetic sessions.
- [x] Private data, cross-account authorization, export and confirmed account deletion have regression coverage.
- [x] Mobile and desktop Chromium workflows, keyboard navigation, tablet widths and selected automated accessibility rules have been exercised.
- [x] A clean PostgreSQL schema can apply the migration sequence and a populated synthetic backup has been restored into a fresh database.
- [x] Staging preflight accepts the synthetic HTTPS configuration and rejects missing credentials, insecure origins and the test database.
- [x] Production-build performance measurements and their limitations are recorded in [PERFORMANCE.md](PERFORMANCE.md).

## Candidate-specific and operational gates

- [ ] Confirm the intended commit passed clean installation, formatting, lint, types, tests, production build and security checks. Use the exact SHA from GitHub Actions.
- [ ] Approve independent product and accessibility review, including physical devices and assistive technology. Confirm performance on the target host.
- [ ] Review production data volumes, locks, compatibility and rollback. Authorize production migrations separately.
- [ ] Verify target secrets, least privilege, network controls, HTTPS, HSTS, cookies, CSP, OAuth recovery and rate limits on the actual host.
- [ ] Approve privacy notices, backup retention and deletion reconciliation. Exercise encrypted off-host recovery and confirm recovery objectives.
- [ ] Assign an operator, test alert delivery and review deployment logs for redaction.
- [ ] Obtain explicit human approval before public deployment or use of paid resources.

No production infrastructure is provisioned by the checks. A missing external approval is never interpreted as consent.
