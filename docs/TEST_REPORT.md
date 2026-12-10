# Test report

Verified on 10 December 2026 with local PostgreSQL 18.7.

| Check                                  | Result                                  |
| -------------------------------------- | --------------------------------------- |
| Prisma migration and status            | VERIFIED, applied and schema up to date |
| Unit tests                             | VERIFIED, 8 passed                      |
| Database integration tests             | VERIFIED, 2 passed                      |
| ESLint                                 | VERIFIED, zero warnings                 |
| Production build and TypeScript        | VERIFIED, Next.js 16.5.1 compiled       |
| Playwright desktop and mobile Chromium | VERIFIED, 6 passed                      |
| npm audit                              | VERIFIED, zero vulnerabilities          |

Next.js warned about a lockfile in the parent Desktop directory. The build and browser tests passed. Hosted CI awaits a run on the pushed commit.
