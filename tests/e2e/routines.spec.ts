import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("creates a measured habit and corrects a historical entry", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace");
  await page.getByRole("link", { name: "Habits and recurring tasks" }).click();
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  await page.getByLabel("View date").fill(yesterday);
  await page.getByRole("button", { name: "View day" }).click();
  await page.getByText("New routine", { exact: true }).click();
  await page.getByLabel("Routine name").fill("Reading minutes");
  await page.getByRole("combobox", { name: "Measure" }).selectOption("minutes");
  await page.getByLabel("Daily target").fill("15");
  await page.getByRole("button", { name: "Create routine" }).click();
  const routine = page
    .getByRole("article")
    .filter({ hasText: "Reading minutes" });
  await routine.getByLabel("Amount").fill("16");
  await routine.getByRole("button", { name: "Save entry" }).click();
  await expect(routine).toContainText("completed · 16 / 15");
  await page.reload();
  await expect(routine).toContainText("completed · 16 / 15");
  await routine.getByLabel("Amount").fill("5");
  await routine.getByRole("button", { name: "Save entry" }).click();
  await expect(routine).toContainText("missed · 5 / 15");
});
