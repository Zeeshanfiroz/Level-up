# Known limitations

- Product requirements are supplied; P0 implementation is incomplete.
- Local-only email/password access is opt-in and requires the loopback origin. Never expose local mode publicly. Public provider configuration, email verification, recovery, session revocation beyond logout and abuse controls remain pending.
- GitHub Actions can be validated locally, but a hosted run requires an authorized push.
- Windows installations may require UAC approval, Docker first-run setup, or a restart. Actual outcomes will be recorded in SETUP_REPORT.md.
- The workspace is under OneDrive. Sync and Windows filesystem overhead may affect dependency installation and build performance.
- The standalone Codex CLI and desktop-bundled runtime have different versions. Existing CLI doctor warnings include sandbox provisioning and background-server state.
- Production networking, CSP, TLS, distributed rate limits, observability, backups, and load testing are pending deployment and product decisions.

- Guest tasks are browser-local; concurrent tab writes may lose edits. Guest-to-account migration, manual theme control and offline synchronization are not implemented.
