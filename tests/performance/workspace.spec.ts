import { expect } from "@playwright/test";
import { test } from "../e2e/account-fixture";

function percentile(values: number[], fraction: number) {
  const sorted = [...values].sort((a, b) => a - b);
  const result = sorted[Math.ceil(fraction * sorted.length) - 1];
  if (result === undefined) throw new Error("Missing performance samples.");
  return Math.round(result * 100) / 100;
}

test("measures warm authenticated reads and landing page paint on loopback", async ({
  page,
  browser,
  signInToTestAccount,
}) => {
  test.setTimeout(120000);
  await signInToTestAccount();
  const settings = await page.request.put("/api/account/settings", {
    headers: { Origin: "http://127.0.0.1:3000" },
    data: { timeZone: "UTC", dailyMinutes: 60, theme: "system" },
  });
  expect(settings.ok()).toBe(true);
  const reads: number[] = [];
  for (let i = 0; i < 55; i++) {
    const start = performance.now();
    const response = await page.request.get("/api/account/settings");
    expect(response.status()).toBe(200);
    expect((await response.json()).dailyMinutes).toBe(60);
    if (i >= 5) reads.push(performance.now() - start);
    await response.dispose();
  }
  const paint: number[] = [];
  for (let i = 0; i < 10; i++) {
    await page.goto("/");
    const lcp = await page.evaluate(
      () =>
        new Promise<number>((resolve, reject) => {
          let latest = 0;
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) latest = entry.startTime;
          });
          observer.observe({
            type: "largest-contentful-paint",
            buffered: true,
          });
          setTimeout(() => {
            observer.disconnect();
            if (latest) resolve(latest);
            else reject(new Error("No LCP observation"));
          }, 1000);
        }),
    );
    paint.push(lcp);
  }
  console.log(
    JSON.stringify({
      browser: browser.version(),
      platform: process.platform,
      authenticatedReads: reads.length,
      p95ReadMs: percentile(reads, 0.95),
      landingNavigations: paint.length,
      p75LcpMs: percentile(paint, 0.75),
    }),
  );
});
