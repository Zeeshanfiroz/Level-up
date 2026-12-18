import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { test } from "../e2e/account-fixture";

declare global {
  interface Window {
    webVitals: typeof import("web-vitals");
    observed: { inp?: number; cls?: number; lcp?: number };
  }
}

function p75(values: number[]) {
  const n = values.sort((a, b) => a - b)[Math.ceil(values.length * 0.75) - 1];
  if (n === undefined) throw Error("Missing observations");
  return Math.round(n * 1000) / 1000;
}

test("measures overview interactions with a populated ninety-day history", async ({
  page,
  browser,
  signInToTestAccount,
}) => {
  test.setTimeout(180000);
  await signInToTestAccount({
    prepare: async (db, userId) => {
      const now = Date.now();
      const ago = (days: number) => new Date(now - days * 86400000);
      const goalId = randomUUID();
      await db.goal.create({
        data: {
          id: goalId,
          userId,
          title: "Learn an instrument",
          start: ago(90),
          deadline: ago(-10),
        },
      });
      await db.task.createMany({
        data: Array.from({ length: 500 }, (_, i) => ({
          userId,
          goalId,
          title: "Practice " + i,
          dueDate: ago(i % 90),
          completedAt: i % 5 ? ago(i % 90) : null,
        })),
      });
      await db.focusSession.createMany({
        data: Array.from({ length: 90 }, (_, i) => ({
          id: randomUUID(),
          userId,
          goalId,
          subject: "Piano",
          mode: "stopwatch",
          status: "completed",
          startedAt: new Date(ago(i).getTime() - 600000),
          endedAt: ago(i),
          elapsedMs: 600000,
          breakMinutes: 0,
        })),
      });
    },
  });
  const library = await readFile(
    "node_modules/web-vitals/dist/web-vitals.iife.js",
    "utf8",
  );
  await page.addInitScript({
    content: library + "\n;window.webVitals=webVitals;",
  });
  const inp: number[] = [],
    cls: number[] = [],
    lcp: number[] = [];
  for (let i = 0; i < 11; i++) {
    await page.goto("/workspace");
    await expect(
      page.getByRole("link", { name: "Learn an instrument" }),
    ).toBeVisible();
    await page.evaluate(() => {
      window.observed = {};
      const opts = { reportAllChanges: true };
      window.webVitals.onCLS((m) => {
        window.observed.cls = m.value;
      }, opts);
      window.webVitals.onLCP((m) => {
        window.observed.lcp = m.value;
      }, opts);
      window.webVitals.onINP(
        (m) => {
          window.observed.inp = m.value;
        },
        { ...opts, durationThreshold: 16 },
      );
    });
    await page.getByRole("button", { name: "Commands" }).click();
    const input = page.getByRole("combobox", { name: "Search commands" });
    await input.pressSequentially("focus", { delay: 40 });
    await expect(
      page.getByRole("option", { name: "Focus timer" }),
    ).toBeVisible();
    await input.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.waitForFunction(
      () => Object.values(window.observed).length === 3,
      undefined,
      { timeout: 5000 },
    );
    const sample = await page.evaluate(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return window.observed;
    });
    if (
      sample.inp === undefined ||
      sample.cls === undefined ||
      sample.lcp === undefined
    )
      throw Error("Missing web vitals");
    if (i) {
      inp.push(sample.inp);
      cls.push(sample.cls);
      lcp.push(sample.lcp);
    }
  }
  console.log(
    JSON.stringify({
      path: "/workspace",
      tasks: 500,
      focusSessions: 90,
      viewport: page.viewportSize(),
      browser: browser.version(),
      samples: inp.length,
      inpP75: p75(inp),
      clsP75: p75(cls),
      lcpP75: p75(lcp),
    }),
  );
});
