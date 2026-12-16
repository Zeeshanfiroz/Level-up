import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("earns task XP and reverses that award on undo", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/tasks");
  await page.getByLabel("Task title").fill("Read chapter");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  const checkbox = page.getByRole("checkbox", { name: "Read chapter" });
  await checkbox.check();
  await expect(page.getByRole("status")).toHaveText("Task completed.");
  await page.getByRole("link", { name: "Rewards and streaks" }).click();
  await expect(
    page.getByRole("heading", { name: "10 XP", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Reward name").fill("Coffee break");
  await page.getByLabel("XP target").fill("10");
  await page.getByRole("button", { name: "Add reward", exact: true }).click();
  await page.getByRole("button", { name: "Claim Coffee break" }).click();
  await expect(page.getByText("Claimed", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "My tasks", exact: true }).click();
  await checkbox.uncheck();
  await expect(page.getByRole("status")).toHaveText("Task reopened.");
  await page.getByRole("link", { name: "Rewards and streaks" }).click();
  await expect(
    page.getByRole("heading", { name: "0 XP", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("First completion", { exact: false }),
  ).toBeVisible();
});
