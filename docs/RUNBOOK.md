# Runbook

Follow README.md for local setup. Ensure DATABASE_URL points to a local or disposable database before applying migrations. Run npm run verify and npm run verify:security.

For isolated local regression checks, create the test database once with `docker compose exec -T db createdb -U levelup levelup_test` using the configured local database role. Run `npm run verify:local` for the same verification suite against that database. GitHub Actions provisions its own disposable PostgreSQL service.

## Google sign-in

Register a Google OAuth **Web application** client with the exact local callback `http://127.0.0.1:3000/api/auth/callback/google`. For a Google consent screen in testing mode, add the intended tester under Audience. Set both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the ignored local environment and restart Next.js. Open the site using the same host as `BETTER_AUTH_URL`. Use a separate web client and HTTPS callback for a future approved deployment. [Google provider setup](https://better-auth.com/docs/authentication/google)

To check the real provider round trip, open My workspace, select Continue with Google, grant consent and confirm the return to the private workspace. Save a planning preference, sign out, then sign in again to confirm account continuity. Google handles identity verification and recovery. The guest workspace works independently of provider configuration.

Retain failed-check evidence and fix root causes. Do not bypass checks or reset databases to resolve failures. No production deployment is authorized. Backup, recovery drills and operational alerts remain pending M11.
