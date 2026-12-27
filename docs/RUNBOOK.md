# Runbook

Follow README.md for local setup. Ensure DATABASE_URL points to a local or disposable database before applying migrations. Run npm run verify and npm run verify:security.

For isolated local regression checks, create the test database once with `docker compose exec -T db createdb -U levelup levelup_test` using the configured local database role. Run `npm run verify:local` for the same verification suite against that database. GitHub Actions provisions its own disposable PostgreSQL service.

## Google sign-in

Register a Google OAuth **Web application** client with the exact local callback `http://127.0.0.1:3000/api/auth/callback/google`. For a Google consent screen in testing mode, add the intended tester under Audience. Set both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the ignored local environment and restart Next.js. Open the site using the same host as `BETTER_AUTH_URL`. Use a separate web client and HTTPS callback for a future approved deployment. [Google provider setup](https://better-auth.com/docs/authentication/google)

To check the real provider round trip, open My workspace, select Continue with Google, grant consent and confirm the return to the private workspace. Save a planning preference, sign out, then sign in again to confirm account continuity. Google handles identity verification and recovery. The guest workspace works independently of provider configuration.

Retain failed-check evidence and fix root causes. Do not bypass checks or reset databases to resolve failures. Production deployments require separate approval. Local restore evidence is in TEST_REPORT.md. The hosting owner needs to confirm recovery controls and alert destinations.

## Netlify and Neon

1. Use a Netlify Free project and a new Neon Free project near the Functions region. Leave billing upgrades off. Use the existing site for subsequent releases. Keep production variables out of previews and untrusted builds.
2. In Netlify, mark the pooled Neon connection `DATABASE_URL` and a random 32-byte or longer `BETTER_AUTH_SECRET` as secrets for production. Select Builds, Functions and Runtime, excluding post-processing. Never commit values or use public prefixes. Netlify's site URL supplies the HTTPS auth origin.
3. Set `LEVELUP_INITIALIZE_NEON=true` for the first deployment to an empty database only. Deploy the verified main revision with the built-in Next.js adapter. The build checks schema history through the direct endpoint and only initializes an empty public schema with that flag. Switch the flag off after success. Review and approve future migrations separately.
4. Check `/api/health`, `/api/ready`, sign-in, guest persistence and anonymous redirects. For a failed deployment check Netlify build logs and Neon activity privately. Preserve the last working deploy and never reset the database to fix a failure.
5. For private workspaces, set the Google credentials below as production secrets and register `https://<assigned-host>/api/auth/callback/google`. For remote coaching, use a billing-free OpenRouter account, store `LEVELUP_AI_KEY` as a production secret and set `LEVELUP_AI_ENABLED=true`. Netlify allows only `openrouter/free` and at most five attempts per user per UTC day. Redeploy after changes. Without those credentials guest tasks stay in the browser and remote coaching is unavailable.

## Free Render preview

1. Use the README deploy link in a Hobby workspace **without a payment method** to avoid bandwidth or build overage charges. Confirm two new Free resources in Singapore and a zero estimate. Stop if Render requests billing, proposes a paid plan or already has a free database in that workspace. Never replace an existing database.
2. Render supplies a private connection, generated auth secret and HTTPS origin. Startup runs the committed migrations on an empty preview database. On subsequent starts it checks migration status and stops on pending changes. Leave automatic deploys off. Review and approve migrations separately before updating a populated database.
3. Check `/api/ready` for HTTP 200, then try the guest workspace. To enable private accounts, register the exact callback `https://<assigned-host>/api/auth/callback/google` and set both Google variables from the sign-in instructions in Render's Environment settings.
4. For optional AI, set `LEVELUP_AI_KEY` there using an [OpenRouter key](https://openrouter.ai/settings/keys) from an account without billing or credits. The preview permits only [openrouter/free](https://openrouter.ai/openrouter/free), with five attempts per user per UTC day. Requests go to OpenRouter and a selected free model provider only after user opt-in. Missing credentials, timeouts and quota errors use local coaching. Save and redeploy, then verify sign-in and one opted-in request with sample data. Never share credentials in chat or Git.

[Render Free limits](https://render.com/docs/free) include sleep after 15 idle minutes and one 1 GB database per workspace. Access ends 30 days after creation and there are no managed backups. Keep this preview separate from production. Export any needed workspace data before expiry. Do not rely on the post-expiry grace period for free recovery.

## Local restore and upgrade rehearsal

Use a private dump destination outside Git. The following steps are for the local Compose database. Choose a fresh destination database and a unique dump name for each run. The example uses the default local role. Do not run these commands against production.

```powershell
docker compose up -d --wait db
docker compose exec -T db pg_dump -U levelup -Fc --no-privileges --no-owner -f /tmp/levelup-rehearsal.dump levelup
docker compose exec -T db pg_restore --list /tmp/levelup-rehearsal.dump
docker compose exec -T db createdb -U levelup levelup_restore_check
docker compose exec -T db pg_restore --exit-on-error --single-transaction -U levelup -d levelup_restore_check /tmp/levelup-rehearsal.dump
```

Compare row counts and migration history with the source. Point a separate local process at the restored database and check the printed database name before running `npm run db:deploy` and `npm run db:status`. Verify expected records and relationships. If an upgrade fails, retain the source and restore a fresh copy for investigation. Use the prior compatible application build with its matching restored schema. A container-local dump is temporary and will not survive container replacement. A production recovery plan needs tested off-host encrypted backups, access controls, retention and a restore time objective before approval.

## Reproducible recovery exercise

Start the local Compose database and run `npm run db:rehearse`. This needs the local Docker socket, port 5432, the Compose role, a plain loopback database URL and permission to create databases. The command provisions two timestamped synthetic databases. It applies the full migration sequence, runs the fixture twice, creates a custom-format container-local dump and restores into the second blank database. Verification checks migration status, joins the goal, schedule, activity and reward data in a read-only transaction and compares totals. It never copies the development database. Both synthetic databases and the temporary container dump remain for inspection. Use `npm run db:seed` to create or verify only the synthetic fixture in a migrated `levelup_test`. The fixture cannot sign in.

## Private staging configuration

Use a clean checkout of the reviewed commit, Node 26 and PostgreSQL 18. Supply a distinct staging Google web client and callback, dedicated database, restricted application role, separate migration role, random auth secret and HTTPS origin. Use a host secret store and an isolated build directory without local dotenv files. Run the following in a private, approved staging environment only.

1. Install with `npm ci`. Build with `npm run build` and check the browser bundle with `npm run verify:security`. Run `npm run test:staging` to exercise the configuration checks on synthetic environment values. Do not run the test database suite against staging.
2. Review the SQL for locks, existing rows, compatibility and the previous build. Require a tested recovery copy and explicit authorization before any production migration. For the dedicated staging database check `npm run db:status`, apply the reviewed changes with `npm run db:deploy` under the migration role, then recheck status.
3. Switch to runtime credentials. Run `npm run check:staging` to validate required fields and the built artifact. Run `npm run start:staging` behind an access-controlled HTTPS proxy on the same host. The application listens on loopback. Preflight checks do not contact Google, prove database isolation or provision infrastructure.
4. Forward the canonical host and protocol from a trusted proxy. Limit bodies, connections and requests. Set TLS, HSTS and edge timeouts. Omit request bodies and query strings from access logs. Use separate staging cookies and exclude private HTML and API responses from shared caches.
5. Check `/api/health` and `/api/ready`, exercise a fresh consent callback, confirm secure cookies and sign-out, then use synthetic accounts for ownership, planning, focus and export checks. Keep public traffic disabled pending review.

## Monitoring and incident response

The liveness endpoint checks the process. The readiness endpoint also requires database connectivity and read access to core planning tables. It deliberately reads no user rows. Use `npm run db:status` separately to check migration history. Sensitive failures log a category, timestamp, severity and random incident identifier. Avoid copying raw framework exceptions into tickets.

Proposed starting alerts for the hosting owner are three failed readiness checks 30 seconds apart, more than 1% server errors over five minutes at meaningful request volume, a sustained authenticated read p95 above 300 ms and a missing daily recovery copy. Page the named operator for any suspected cross-account read. No alerts are routed by the local application.

On an incident, record the UTC window, release commit and incident identifiers. Restrict traffic, stop affected writes, preserve evidence privately and check database connectivity, recent releases and provider status. For an application regression use the last compatible artifact. If compatibility is uncertain, restore to an isolated database, verify migration history and reconcile post-backup writes and deletions before switching traffic. Never reverse a migration in place on the strength of a failed health check. Recheck both probes and private smoke tests, then document the cause and recovery duration. Assign retention, recovery point and recovery time objectives before launch.

## Optional AI Coach

The local coach works without credentials. Leave `LEVELUP_AI_ENABLED=false` unless the owner approves a provider and its costs. For an approved OpenAI-compatible Chat Completions endpoint, supply the HTTPS URL, model and key from the server environment as listed in .env.example. Keep the key out of browser and build variables. Set a provider-side spending cap before opting in. This application does not configure billing.

The user chooses whether to share goal text and answers, schedule edits and step titles, or seven-day totals. Notes, identity and account exports stay out of prompts. Failed calls count toward the atomic per-account UTC daily limit (default 10, maximum 50). Invalid JSON, timeout, exhausted quota or missing configuration uses the local coach. No provider may book a calendar block. The user approves a goal first and then approves the edited calendar preview separately. Replanning only moves eligible future, single-block task bookings and preserves their IDs.

## Daily tools and reconnect

Reminders run for visible upcoming bookings while Today stays open. Choose a lead time and optionally grant browser permission. The notification text is generic. Delivery depends on the browser and device. There is no background push service.

While Today is loaded, offline completions stay pending in memory. Confirm each after reconnecting, before navigating away. A task that changed on another device must be reviewed again. A note can be kept in this tab’s session storage and recovered on the same day in the same session. Save it to sync. Conflicting saved text is shown for comparison after reload. Closing the tab or signing out can discard local drafts. Private pages are never cached for offline launch. Saved notes are included in export and account deletion.
