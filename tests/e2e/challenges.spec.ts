import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });

test("selects an optional interview challenge and records a problem without automatic bookings", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/goals");
  await expect(page.getByText("No goals yet.")).toBeVisible();
  await expect(page.getByText(/Job-Ready/)).toHaveCount(0);
  await page.getByRole("link", { name: "Explore optional challenges" }).click();
  await page.getByRole("button", { name: "Preview Job-Ready" }).click();
  await expect(page.getByText(/480 min in this template/)).toBeVisible();
  await page.getByLabel("Challenge title").fill("Prepare for interviews");
  await page.getByText("Milestone preview (30)").click();
  await page.getByLabel(/^Milestone 1\s+·/).fill("Review pointers");
  await page.getByRole("button", { name: "Create challenge" }).click();
  await expect(
    page.getByRole("heading", { name: "Prepare for interviews" }),
  ).toBeVisible();
  await expect(page.getByText(/^Review pointers ·/)).toBeVisible();
  await page
    .getByRole("link", { name: "Challenge schedule and trackers" })
    .click();
  await page.getByLabel("Entry title").fill("Find the root");
  await page.getByLabel("Topic").fill("Trees");
  await page.getByLabel("Platform").fill("Practice");
  await page
    .getByRole("combobox", { name: "Status", exact: true })
    .selectOption("solved");
  await page.getByRole("button", { name: "Record practice" }).click();
  await expect(page.getByText("trees · 1/1 solved")).toBeVisible();
  await page.getByRole("link", { name: "Analytics" }).click();
  await expect(page.getByText("trees · 1/1 solved")).toBeVisible();
  await page.getByRole("link", { name: "Calendar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "English communication" }),
  ).toHaveCount(0);
});

test("creates an independent 60-day challenge and explicitly books an edited schedule", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/goals/challenges");
  await page.getByRole("button", { name: "Build my own" }).click();
  await page.getByLabel("Challenge title").fill("Practice music");
  await page.getByLabel("Duration").selectOption("60");
  await page.getByRole("button", { name: "Add a block" }).click();
  await page.getByLabel("Block 1", { exact: true }).fill("Guitar");
  await page.getByRole("button", { name: "Create challenge" }).click();
  await page
    .getByRole("link", { name: "Challenge schedule", exact: true })
    .click();
  await expect(page.getByText("Practice trackers")).toHaveCount(0);
  await page.getByText("Edit schedule").click();
  await page.getByLabel("Block 1", { exact: true }).fill("Guitar chords");
  await page.getByRole("button", { name: "Save schedule" }).click();
  await expect(
    page.getByRole("heading", { name: /Daily schedule · version 2/ }),
  ).toBeVisible();
  await page.getByText(/08:00 – 08:30 · Guitar chords/).click();
  await page.getByRole("button", { name: "Add to calendar" }).click();
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Review calendar" }).click();
  await expect(
    page.getByRole("heading", { name: /Guitar chords/ }),
  ).toBeVisible();
});
