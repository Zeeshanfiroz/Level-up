import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("plans a goal, completes its milestone and detects a calendar overlap", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace");
  await page.getByRole("link", { name: "Goals", exact: true }).click();
  await page.getByText("New goal", { exact: true }).click();
  await page.getByLabel("Goal title").fill("Interview practice");
  await page.getByLabel("Start date").fill("2025-03-01");
  await page.getByLabel("Deadline").fill("2025-03-31");
  await page.getByRole("button", { name: "Create goal" }).click();
  await page.getByRole("link", { name: "Interview practice" }).click();
  await page.getByLabel("Milestone title").fill("Mock interview");
  await page.getByLabel("Milestone date").fill("2025-03-15");
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByRole("button", { name: "Complete milestone" }).click();
  await expect(
    page.getByRole("button", { name: "Reopen milestone" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Plan time for this goal" }).click();
  await page.getByLabel("Planner date").fill("2025-03-15");
  await page.getByRole("button", { name: "Show plan" }).click();
  await page.getByText("New time block", { exact: true }).click();
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Schedule block" }) });
  await form.getByLabel("Block title").fill("Practice round");
  await form.getByRole("button", { name: "Schedule block" }).click();
  await expect(
    page.getByRole("heading", { name: /Practice round/ }),
  ).toBeVisible();
  await form.getByLabel("Block title").fill("Overlapping round");
  await form.getByRole("button", { name: "Schedule block" }).click();
  await expect(form.getByRole("status")).toContainText("Time conflict");
});
