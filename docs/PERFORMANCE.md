# Performance

## Local production build, 10 December 2026

The authenticated settings read and landing page were measured on Windows with an Intel Core i7-8665U, 16 GiB RAM, Docker PostgreSQL 18 and Playwright Chromium 159.0.8154.6. The browser and application ran on the same machine over loopback. CPU and network throttling were disabled.

| Chromium profile  | Viewport   | Authenticated settings read p95 | Landing LCP p75 |
| ----------------- | ---------- | ------------------------------: | --------------: |
| Desktop Chrome    | 1280 × 720 |                        24.36 ms |           64 ms |
| Pixel 7 emulation | 412 × 839  |                        21.31 ms |           52 ms |

Each profile used a synthetic signed-in user with one stored settings row. Five warm-up reads preceded 50 sequential timed reads. The client measured the round trip through JSON validation. Ten navigations in the same browser context measured buffered LCP during the first second after load. A second desktop profile in the initial run returned 24.35 ms and 92 ms respectively. The current configuration keeps the two distinct profiles.

Run `npm run build` and `npm run measure:local` against the prepared local test database. The Verify workflow runs the same production measurement suite on manual dispatch or on PRs with `[performance]` in the title. This isolates the browser run from concurrent compilation and database drills. Release targets are LCP p75 ≤ 2.5 s, INP p75 ≤ 200 ms, CLS p75 ≤ 0.1 and typical authenticated API reads p95 < 300 ms. Field percentiles and production concurrency still require a deployed environment.

The application uses static public pages, system fonts and a PostgreSQL pool bounded to ten connections per process. The calendar limits each result type to 250 records per date range and exposes truncation in the interface.

## Authenticated dashboard, 2026-12-16

Local production build of `afbe352`, Windows, Chromium 159.0.8154.6, local PostgreSQL 18 and loopback HTTP with no throttling. Run `npm run measure:local`. The dashboard fixture signs in to a fresh synthetic account and adds five tasks due today. Each route receives one warm-up navigation followed by ten measured navigations in one context. Each profile uses a separate account. Percentiles use nearest rank.

| Profile                     | Route         | LCP p75 | Initial layout shift p75 | Navigation TTFB p95 |
| --------------------------- | ------------- | ------: | -----------------------: | ------------------: |
| Desktop 1280 × 720          | Overview      |  120 ms |                        0 |            128.6 ms |
| Desktop 1280 × 720          | 30-day report |  244 ms |                        0 |              357 ms |
| Pixel 7 emulation 412 × 839 | Overview      |  152 ms |                        0 |            136.9 ms |
| Pixel 7 emulation 412 × 839 | 30-day report |  116 ms |                        0 |            450.7 ms |

The separate authenticated settings API benchmark recorded p95 of 39.14 ms on desktop and 21.84 ms on mobile over 50 sequential reads per profile. Landing LCP p75 was 76 ms and 64 ms respectively. Full-page navigation includes rendering and client overhead. Its first-byte timing measures a different operation from an API read. With ten samples p95 is the slowest navigation. The 30-day route warrants further measurement. The layout observer only sums unexpected shifts through one second after load. Field CLS, INP, network delay and concurrent usage remain unmeasured.

## Follow-up after consolidating reward reads

The 30-day report previously issued four unnecessary history and collection queries and a separate transaction. Dashboard and analytics now retrieve only the summary fields needed in the activity transaction. The dashboard also selects its three latest achievements. Both benchmark profiles passed on a new local production build using the same dataset and browser.

| Profile                     | Route         | LCP p75 | Initial layout shift p75 | Navigation TTFB p95 |
| --------------------------- | ------------- | ------: | -----------------------: | ------------------: |
| Desktop 1280 × 720          | Overview      |  368 ms |                        0 |            509.5 ms |
| Desktop 1280 × 720          | 30-day report |  148 ms |                        0 |            120.2 ms |
| Pixel 7 emulation 412 × 839 | Overview      |  120 ms |                        0 |             65.5 ms |
| Pixel 7 emulation 412 × 839 | 30-day report |  140 ms |                        0 |             82.9 ms |

First-byte results improved for the 30-day report on both profiles. The desktop overview was slower in this run. This small local comparison cannot establish a general speedup. Retain the single transaction for consistency and remeasure larger histories and tail latency under controlled load before release.

## December 18 · Privacy build with concurrent local load

The first extended run passed four existing measurements and failed both new history cases. The browser initialization script loaded the library inside a wrapper without exposing its measurement API. Explicitly attaching the test-only library to the page fixed that error. The next `npm run measure:local` completed all six cases. This run shared the laptop with database recovery and development checks. The following figures retain that contention.

| Profile | Settings p95 | Landing LCP p75 | Overview LCP p75 | Monthly report LCP p75 | Large history LCP p75 | Large history INP p75 | Large history CLS p75 |
| ------- | -----------: | --------------: | ---------------: | ---------------------: | --------------------: | --------------------: | --------------------: |
| Desktop |    725.18 ms |          280 ms |         2,956 ms |               1,536 ms |              2,784 ms |                 80 ms |                     0 |
| Pixel 7 |    123.08 ms |          176 ms |           896 ms |                 932 ms |              1,020 ms |                 88 ms |                     0 |

Desktop overview LCP and API read latency exceeded the initial targets in this run. These numbers do not isolate the cause. The new test creates 500 synthetic tasks and 90 completed sessions over 90 days, opens the command dialog, types a search and dismisses it. It uses [web-vitals](https://github.com/GoogleChrome/web-vitals) 6.2.3 in the Playwright harness only, recording ten visits after one warm-up and observing the page for another second after interaction. CLS and INP describe this short interaction window. The other fixtures remain five dashboard tasks and a separate settings row with 50 timed reads. Browser, network, hardware and profile sizes match the December 16 loopback setup. Public pages now render on request for CSP nonces.

## Isolated production benchmark on the CI runner

[GitHub Actions run 50241006967](https://github.com/Zeeshanfiroz/Level-up/actions/runs/50241006967) verified commit `c3fad14` on December 18. The production server, disposable PostgreSQL 18 service and Chromium 159.0.8154.6 ran on the same Ubuntu runner over loopback. The runner executed the six measurements in sequence after compilation, tests and audit. Viewports were 1280 × 720 and Pixel 7 emulation at 412 × 839. No intentional network or CPU throttling was enabled. Sampling and dataset sizes follow the local protocol above. LCP, INP and CLS use p75.

| Profile | API p95 | Landing LCP | Overview LCP | Report LCP | Large history LCP | Large history INP | Large history CLS |
| ------- | ------: | ----------: | -----------: | ---------: | ----------------: | ----------------: | ----------------: |
| Desktop | 8.51 ms |       52 ms |       352 ms |     356 ms |            352 ms |             24 ms |                 0 |
| Pixel 7 |  9.5 ms |       44 ms |       380 ms |     356 ms |            364 ms |             16 ms |                 0 |

All four lab targets were met for the recorded samples. The separate overview and report navigation TTFB p95 values were 15.8 and 13.7 ms on desktop and 13.3 and 12.2 ms in mobile emulation. The measurements cover local HTTP on a hosted runner. They do not establish a production SLA. The slower Windows measurements remain relevant to low-resource environments. Neither run measures production concurrency or external identity latency.

## Today · Local query measurement

On the same Linux workspace with Node 24 and PostgreSQL 18, created 500 synthetic tasks due today with 495 completed. Timed 20 sequential calls to readOverview after five warm-ups, counting Prisma query events including transaction boundaries. Removing unused achievement and reward-summary reads and adding the daily note reduced 11 calls to 10. Median latency moved from 9.96 to 9.23 ms and nearest-rank p95 from 13.72 to 10.55 ms. This small local sample measures the server read only. Network and production concurrency remain unmeasured.
