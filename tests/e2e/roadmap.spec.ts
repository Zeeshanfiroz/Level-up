import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("previews, revises and approves a custom goal, then measures a real focus session", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/goals");
  await page.getByText("New goal", { exact: true }).click();
  await page.getByLabel("Goal title").fill("Build a garden");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(
    page.getByRole("link", { name: "Build a garden" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Roadmap", exact: true }).click();
  await page.getByRole("button", { name: "Add window" }).click();
  await page.getByRole("button", { name: "Save availability" }).click();
  await expect(
    page.getByText(/Weekly availability · 1 windows?/),
  ).toBeVisible();
  const start = page.getByLabel("Week starting");
  const monday = new Date((await start.inputValue()) + "T00:00:00Z");
  monday.setUTCDate(monday.getUTCDate() + ((8 - monday.getUTCDay()) % 7 || 7));
  await start.fill(monday.toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Preview roadmap" }).click();
  await page.getByLabel("Roadmap step").fill("Plant herbs");
  await page.getByRole("button", { name: "Regenerate suggestions" }).click();
  await expect(page.getByText(/Draft 2 ·/)).toBeVisible();
  await expect(page.getByLabel("Roadmap step")).toHaveValue("Plant herbs");
  await page.reload();
  await expect(page.getByLabel("Roadmap step")).toHaveValue("Plant herbs");
  await page.getByRole("button", { name: "Approve schedule" }).click();
  await page.getByRole("link", { name: "View calendar" }).click();
  await expect(
    page.getByRole("heading", { name: /Plant herbs/ }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Focus timer" }).click();
  await page.getByLabel("Focus goal").selectOption({ label: "Build a garden" });
  await page.getByLabel("Subject").fill("Garden planning");
  await page.getByLabel("Timer mode").selectOption("stopwatch");
  await page.getByRole("button", { name: "Start focus" }).click();
  await page.getByRole("button", { name: "Finish session" }).click();
  await expect(
    page.getByRole("heading", { name: "Scheduled break" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Goals", exact: true }).click();
  await page.getByRole("link", { name: "Build a garden" }).click();
  const tracking = page.getByText(/Last 7 days · .* focused/);
  await expect(tracking).toBeVisible();
  await expect(tracking).not.toContainText("00:00:00 focused");
  await page.getByRole("link", { name: "Analytics" }).click();
  await expect(
    page.getByText("Garden planning", { exact: true }),
  ).toBeVisible();
  const result = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: "Build a garden" }) });
  await expect(result).toContainText("focused");
  await expect(result).not.toContainText("00:00:00 focused");
});
