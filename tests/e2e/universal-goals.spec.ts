import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("records progress without a deadline and warns before overbooking", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/goals");
  await page.getByText("New goal", { exact: true }).click();
  await page.getByLabel("Goal title").fill("Run further");
  await page.getByLabel("Goal priority").selectOption("high");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText(/high priority · Open-ended/)).toBeVisible();
  await page.getByRole("link", { name: "Run further" }).click();
  await page.getByText("Add a metric", { exact: true }).click();
  await page.getByLabel("Metric name").fill("Distance");
  await page.getByLabel("Unit", { exact: true }).fill("km");
  await page.getByLabel("Target value").fill("10");
  await page.getByRole("button", { name: "Create metric" }).click();
  await page.getByText("Record progress", { exact: true }).click();
  await page.getByLabel("Current value").fill("6.5");
  await page.getByRole("button", { name: "Save reading" }).click();
  await expect(page.getByText("6.5 / 10 km", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Plan time for this goal" }).click();
  await page.getByText("New time block", { exact: true }).click();
  await page.getByLabel("Block title").fill("Long run");
  await page.getByLabel("Starts at").fill("2027-04-01T09:00");
  await page.getByLabel("Ends at").fill("2027-04-01T10:30");
  await page.getByRole("button", { name: "Schedule block" }).click();
  await expect(page.getByText(/Workload warning/)).toBeVisible();
  await page.getByLabel("Schedule above my daily budget").check();
  await page.getByRole("button", { name: "Schedule block" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
});
