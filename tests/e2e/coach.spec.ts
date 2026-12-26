import { expect } from "@playwright/test";
import { test } from "./account-fixture";

test("reviews a coached goal, edits a draft and approves a weekly calendar", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace");
  await page.getByLabel("Task for today").fill("Read a chapter");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByRole("button", { name: "Complete Read a chapter" }).click();
  await expect(page.getByText("1 / 1 · 100%")).toBeVisible();
  await page.getByRole("link", { name: "AI Coach", exact: true }).click();
  await page.getByLabel("What do you want to achieve?").fill("Study Japanese");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/Which topic/).fill("Kanji");
  await page.getByRole("button", { name: "Generate roadmap" }).click();
  await page.getByLabel("Step 1", { exact: true }).fill("Read five characters");
  // Start on the next weekday so this case is independent of the wall clock.
  const tomorrow = (new Date().getUTCDay() + 1) % 7;
  await page.getByLabel("Weekday").first().selectOption(String(tomorrow));
  while (
    (await page.getByRole("button", { name: "Remove window" }).count()) > 1
  )
    await page.getByRole("button", { name: "Remove window" }).last().click();
  await page.getByLabel("Track a custom metric").check();
  await page.getByLabel("Metric", { exact: true }).fill("Words");
  await page.getByLabel("Unit", { exact: true }).fill("words");
  await page.getByLabel("Target", { exact: true }).fill("20");
  await page
    .getByRole("button", { name: "Approve goal & preview week" })
    .click();
  await expect(page.getByLabel("Roadmap step").first()).toHaveValue(
    "Read five characters",
  );
  await page.getByLabel("Adjust with Coach").fill("Move all 5 minutes later");
  await page.getByRole("button", { name: "Preview edit" }).click();
  await expect(page.getByLabel("Start time").first()).toHaveValue("09:05");
  await page.getByRole("button", { name: "Approve schedule" }).click();
  await page.getByRole("link", { name: "View calendar" }).click();
  const entry = page.getByRole("heading", { name: /Read five characters/ });
  await expect(entry).toBeVisible();
  await page.getByRole("link", { name: "AI Coach", exact: true }).click();
  await page.getByRole("button", { name: "Review my week" }).click();
  await expect(
    page.getByRole("link", { name: /Plan with .*minute breaks/ }),
  ).toBeVisible();
});
