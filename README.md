# LevelUp

Personal Growth OS. See docs/PRODUCT_SPEC.md for the approved product scope. The guest workspace is a limited development preview.

## Local development

Use Node.js LTS 26, npm, and Docker Desktop with its Linux engine running.

```powershell
npm ci
npm run env:init
npm run db:up
npm run db:generate
npm run db:deploy
npm run test:e2e:install
npm run verify
npm run dev
```

Open http://127.0.0.1:3000. The environment initializer preserves an existing .env and generates random credentials for a new one. Keep the credentials private.

`npm run verify` checks formatting, lint, schema, types, unit tests, migrations, database integration, production build, and Chromium browser tests. It requires the local database. It applies committed migrations to DATABASE_URL, which should point to a local or disposable test database. `npm run verify:security` audits dependencies.

`npm run db:down` stops the database while retaining its volume. Create development migrations with `npm run db:migrate -- --name descriptive_name` and review the SQL before committing it.

See docs/SETUP_REPORT.md for actual verification status, docs/ARCHITECTURE.md for boundaries, and AGENTS.md for engineering conventions.

## Local account preview

Use a disposable local database. Set `LEVELUP_LOCAL_AUTH=true` in the ignored `.env` and run `npm run dev` on the documented loopback address. Visit `/login` to create a synthetic account. Never enable this flag on an externally reachable server. Email verification and recovery are not available. Playwright enables local auth for its own loopback server; tests create synthetic accounts, so run them only against a disposable database. Public authentication remains disabled by default.
