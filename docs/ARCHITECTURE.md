# Architecture

## Foundation

LevelUp uses Next.js App Router with React and strict TypeScript. Server Components are the default. Tailwind CSS supplies styling and source-owned shadcn/ui primitives live in src/components/ui.

PostgreSQL stores persistent data. Prisma v7 uses the PostgreSQL driver adapter and a generated client. Better Auth supplies session and provider infrastructure. Zod validates server environment configuration.

Prisma v7 was selected because Better Auth's Prisma adapter currently supports that major. TypeScript 5.9 is within the supported Next.js tooling range. Exact installed dependency versions are recorded in package-lock.json.

## Boundaries

| Path              | Responsibility                                          |
| ----------------- | ------------------------------------------------------- |
| src/app           | Routing, layouts, pages, HTTP adapters                  |
| src/components/ui | Reusable accessible UI primitives                       |
| src/lib           | Shared pure utilities                                   |
| src/server        | Server-only environment, authentication, database       |
| src/features      | Future product modules, created when requirements exist |
| prisma            | Schema and reviewed SQL migration history               |
| tests/unit        | Component interaction and validation                    |
| tests/integration | Real PostgreSQL constraints and transactions            |
| tests/e2e         | Production-server browser and HTTP verification         |

## Data and authentication

The baseline schema contains User, Session, Account, and Verification for Better Auth. Unique identifiers, provider-account uniqueness, foreign keys, and cascade behavior protect consistency. Product entities and tenancy are pending.

Database and auth clients initialize lazily, allowing builds without live database access. Server modules reject imports into client bundles. The pool is bounded to ten connections per application process.

The approved beta identity provider is Google. Better Auth manages OAuth state, callback processing, session cookies and sign-out. Each identity owns a private workspace. Email verification and account recovery use the Google account. OAuth client configuration is optional for guest-only installations. The server derives the settings owner from the session and encrypts stored OAuth tokens. Test-only session helpers live in the browser test suite.

## Local infrastructure and delivery

Docker Compose runs PostgreSQL 18 with loopback-only port publishing and a persistent volume. Credentials come from ignored .env. The local Next.js server also binds to loopback.

GitHub Actions defines the same verification command with a disposable PostgreSQL service and Chromium. Hosted execution requires a future authorized push. Production hosting, TLS, CSP, distributed rate limiting, backups, and observability depend on approved deployment requirements.

References are the official [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation), [Better Auth Prisma adapter guide](https://better-auth.com/docs/adapters/prisma), and [shadcn/ui Next.js guide](https://ui.shadcn.com/docs/installation/next).

## M01 guest preview

src/features/guest contains pure task rules and the client workspace. The guest route stores validated records in browser local storage. There are no new database entities or dependencies. Account-owned workflows must remain server-authoritative.
