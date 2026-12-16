import { expect } from "@playwright/test";
import { test } from "../e2e/account-fixture";

function quantile(values: number[], fraction: number) {
  const sorted = [...values].sort((a, b) => a - b);
  const value = sorted[Math.ceil(fraction * sorted.length) - 1];
  if (value === undefined) throw Error("No dashboard samples");
  return Math.round(value * 1000) / 1000;
}

test("measures the populated private dashboard and monthly report", async ({
  page,
  browser,
  signInToTestAccount,
}) => {
  test.setTimeout(180000);
  await signInToTestAccount();
  await page.goto("/workspace");
  for (let i = 1; i <= 5; i++) {
    await page.getByLabel("Task for today").fill("Practice session " + i);
    await page.getByRole("button", { name: "Add task" }).click();
    await expect(page.getByText("0 / " + i + " · 0%")).toBeVisible();
  }
  for (const path of ["/workspace", "/workspace/analytics?days=30"]) {
    const paints: number[] = [],
      shifts: number[] = [],
      responses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const response = await page.goto(path);
      expect(response?.ok()).toBe(true);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        path === "/workspace" ? "My workspace" : "Analytics",
      );
      const sample = await page.evaluate(async () => {
        let lcp = 0,
          shift = 0;
        const paintObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) lcp = entry.startTime;
        });
        const layoutObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (
              "value" in entry &&
              typeof entry.value === "number" &&
              "hadRecentInput" in entry &&
              !entry.hadRecentInput
            )
              shift += entry.value;
          }
        });
        paintObserver.observe({
          type: "largest-contentful-paint",
          buffered: true,
        });
        layoutObserver.observe({ type: "layout-shift", buffered: true });
        await new Promise((resolve) => setTimeout(resolve, 1000));
        paintObserver.disconnect();
        layoutObserver.disconnect();
        const nav = performance.getEntriesByType("navigation")[0];
        if (!lcp || !(nav instanceof PerformanceNavigationTiming))
          throw Error("No paint or navigation entry");
        return { lcp, shift, ttfb: nav.responseStart - nav.startTime };
      });
      if (i > 0) {
        paints.push(sample.lcp);
        shifts.push(sample.shift);
        responses.push(sample.ttfb);
      }
    }
    console.log(
      JSON.stringify({
        path,
        browser: browser.version(),
        viewport: page.viewportSize(),
        samples: paints.length,
        lcpP75: quantile(paints, 0.75),
        initialShiftP75: quantile(shifts, 0.75),
        ttfbP95: quantile(responses, 0.95),
      }),
    );
  }
});
