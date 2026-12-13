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
