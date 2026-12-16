import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });

test("adds a priority from the overview and reports its completion with real history", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace");
  await expect(page.getByText("No items due", { exact: true })).toBeVisible();
  await page.getByLabel("Task for today").fill("Choose a trail");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("0 / 1 · 0%")).toBeVisible();
  await page.getByRole("link", { name: "My tasks" }).click();
  await page.getByRole("checkbox", { name: "Choose a trail" }).check();
  await expect(page.getByRole("status")).toHaveText("Task completed.");
  await page.getByRole("link", { name: "Analytics" }).click();
  await expect(page.getByText("100% · 1/1", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Last 30 days" }).click();
  await expect(
    page.getByRole("link", { name: "Last 30 days" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("No history", { exact: true })).toHaveCount(29);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
