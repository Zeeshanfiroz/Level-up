import { expect, type Page } from "@playwright/test";
import type axe from "axe-core";
import { test } from "./account-fixture";
declare global {
  interface Window {
    axe: typeof axe;
  }
}

test.use({ trace: "off", screenshot: "off", reducedMotion: "reduce" });

async function audit(page: Page, view: string) {
  await expect(page.locator("main h1")).toBeVisible();
  const result = await page.evaluate(async () => {
    const scan = await window.axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      checks: scan.passes.length,
      failures: scan.violations.map((rule) => ({
        id: rule.id,
        targets: rule.nodes.slice(0, 4).map((n) => n.target),
      })),
    };
  });
  expect.soft(result.overflow, view + " viewport").toBe(false);
  expect.soft(result.checks, view + " automated rules").toBeGreaterThan(0);
  expect.soft(result.failures, view).toEqual([]);
}

test("supports keyboard commands, visible focus, dismissal and skip navigation", async ({
  page,
  signInToTestAccount,
}) => {
  test.setTimeout(90000);
  await signInToTestAccount();
  await page.goto("/workspace");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await skip.press("Enter");
  await expect(page.locator("#workspace-content")).toBeFocused();
  const button = page.getByRole("button", { name: "Commands" });
  await button.focus();
  await button.press("Enter");
  const search = page.getByRole("combobox", { name: "Search commands" });
  await expect(search).toBeFocused();
  await expect(search).toHaveCSS("outline-style", "solid");
  await search.fill("nothing matching");
  await expect(page.getByText(/No match/)).toBeVisible();
  await search.press("Escape");
  await expect(button).toBeFocused();
  await page.keyboard.press("Control+k");
  await search.press("ArrowDown");
  await expect(
    page.getByRole("dialog").getByRole("option", { selected: true }),
  ).toHaveText("Overview");
  await search.fill("roadmap");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/workspace\/roadmap$/);
  await expect(page).toHaveTitle("Roadmap · LevelUp");
  await expect(
    page.getByRole("link", { name: "Roadmap", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Today", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await search.press("Enter");
  await expect(page.getByLabel("Task for today")).toBeFocused();
});

test("checks core workflows, contrast and responsive widths across themes", async ({
  page,
  signInToTestAccount,
}) => {
  test.setTimeout(180000);
  await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
  await signInToTestAccount();
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/workspace");
  await audit(page, "Light overview");
  await page.getByRole("button", { name: "Commands" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await audit(page, "Commands dialog");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Profile and settings" }).click();
  await page.getByLabel("Workspace theme").selectOption("dark");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await expect(page.locator("aside")).toHaveCSS("color-scheme", "dark");
  await page.keyboard.press("Escape");
  await audit(page, "Dark overview");
  for (const view of [
    "planner",
    "coach",
    "tasks",
    "routines",
    "goals",
    "calendar",
    "roadmap",
    "focus",
    "rewards",
    "analytics",
    "privacy",
    "goals/challenges",
  ]) {
    await page.goto("/workspace/" + view);
    await audit(page, view);
  }
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.getByRole("button", { name: "Preview Job-Ready" }).click();
  await expect(page.getByLabel("Challenge title")).toBeVisible();
  await audit(page, "Tablet challenge editor");
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Today", exact: true }),
  ).toBeVisible();
  await audit(page, "Tablet overview");
});
