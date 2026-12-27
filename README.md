# LevelUp

LevelUp turns personal goals into daily tasks and a calendar you control.

- **Today** shows priorities, one-click completion, focus, reminders and your daily note.
- **Planner** brings together goals, tasks, habits, calendar and editable roadmaps.
- **AI Coach** asks about your goal, proposes a path and reviews your last seven days. Approve the goal, edit the proposed schedule, then approve bookings separately.
- **Progress** compares planned and actual work, with a weekly review and notes. Rewards remain optional.

Open the profile menu for planning preferences, privacy and sign-out. Guest tasks stay in the current browser. The coach runs locally by default. See [provider configuration](docs/RUNBOOK.md#optional-ai-coach) and the [product specification](docs/PRODUCT_SPEC.md).

## Netlify + Neon

LevelUp runs on Netlify's Next.js runtime with a pooled Neon PostgreSQL connection. The [deployment guide](docs/RUNBOOK.md#netlify-and-neon) covers private settings, first deployment, verification and the optional free AI provider.

## Free Render preview

[Deploy to Render](https://render.com/deploy?repo=https://github.com/Zeeshanfiroz/Level-up) creates a new web service and a private PostgreSQL database. Confirm both plans are Free in a workspace without a payment method. **The database expires after 30 days.** Use sample data. See the [setup and expiry instructions](docs/RUNBOOK.md#free-render-preview) for Google sign-in and optional free AI.

## Local development

Use Node.js LTS 26, npm, and Docker Desktop with its Linux engine running.

```powershell
npm ci
npm run env:init
npm run db:up
npm run db:generate
npm run db:deploy
docker compose exec -T db createdb -U levelup levelup_test
npm run test:e2e:install
npm run verify
npm run verify:security
npm run dev
```

Open [LevelUp](http://127.0.0.1:3000). The environment initializer preserves an existing .env and generates random credentials for a new one. Keep the credentials private.

To enable private workspaces, configure a Google OAuth web client as described in the [runbook](docs/RUNBOOK.md#google-sign-in).

Create `levelup_test` once. The example uses the default local database role. Stop any server using port 3000 before verification. `npm run verify` checks formatting, lint, schema, types, unit tests, migrations, database integration, production build and Chromium browser tests. Its wrapper selects the loopback test database and temporary authentication settings. `npm run verify:security` checks tracked files and browser assets for selected credentials, then audits dependencies.

`npm run db:down` stops the database while retaining its volume. Create development migrations with `npm run db:migrate -- --name descriptive_name` and review the SQL before committing it.

Use `npm run db:seed` for optional synthetic test data and `npm run db:rehearse` for a self-contained local recovery check. Run `npm run measure:local` on a production build with port 3000 free. See the [project guide](docs/PROJECT_GUIDE.md), [architecture](docs/ARCHITECTURE.md), [runbook](docs/RUNBOOK.md), [test report](docs/TEST_REPORT.md) and [release checklist](docs/RELEASE_CHECKLIST.md).
