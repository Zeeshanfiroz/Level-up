# Performance

## Local production build, 10 December 2026

The authenticated settings read and landing page were measured on Windows with an Intel Core i7-8665U, 16 GiB RAM, Docker PostgreSQL 18 and Playwright Chromium 159.0.8154.6. The browser and application ran on the same machine over loopback. CPU and network throttling were disabled.

| Chromium profile  | Viewport   | Authenticated settings read p95 | Landing LCP p75 |
| ----------------- | ---------- | ------------------------------: | --------------: |
| Desktop Chrome    | 1280 × 720 |                        24.36 ms |           64 ms |
| Pixel 7 emulation | 412 × 839  |                        21.31 ms |           52 ms |

Each profile used a synthetic signed-in user with one stored settings row. Five warm-up reads preceded 50 sequential timed reads. The client measured the round trip through JSON validation. Ten navigations in the same browser context measured buffered LCP during the first second after load. A second desktop profile in the initial run returned 24.35 ms and 92 ms respectively. The current configuration keeps the two distinct profiles.

Run `npm run build` and `npm run measure:local` against the prepared local test database. Field percentiles, INP, CLS, production concurrency and performance with large account histories remain unverified. Release targets are LCP p75 ≤ 2.5 s, INP p75 ≤ 200 ms, CLS p75 ≤ 0.1 and typical authenticated API reads p95 < 300 ms.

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
