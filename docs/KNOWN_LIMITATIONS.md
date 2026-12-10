# Known limitations

- Product requirements are supplied; P0 implementation is incomplete.
- A real Google consent and callback check requires the installation's OAuth web client and a test account. The automated provider hand-off uses a synthetic client. Google handles identity recovery.
- GitHub Actions can be validated locally, but a hosted run requires an authorized push.
- Windows installations may require UAC approval, Docker first-run setup, or a restart. Actual outcomes will be recorded in SETUP_REPORT.md.
- The workspace is under OneDrive. Sync and Windows filesystem overhead may affect dependency installation and build performance.
- The standalone Codex CLI and desktop-bundled runtime have different versions. Existing CLI doctor warnings include sandbox provisioning and background-server state.
- Production networking, CSP, TLS, distributed rate limits, observability, backups, and load testing are pending deployment and product decisions.

- Guest tasks are browser-local. Concurrent tab writes may lose edits. The account import preserves the original guest copy. Offline synchronization remains pending.
