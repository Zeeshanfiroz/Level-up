import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("persists a paused stopwatch, syncs another tab and records the break", async ({
  page,
  context,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/focus");
  await page.getByLabel("Subject").fill("Systems design");
  await page.getByLabel("Timer mode").selectOption("stopwatch");
  await page.getByRole("button", { name: "Start focus" }).click();
  await expect(
    page.getByRole("button", { name: "Finish session" }),
  ).toBeEnabled();
  await page.getByLabel("Distraction note").fill("Check messages later");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Distraction note")).toHaveValue(
    "Check messages later",
  );
  const second = await context.newPage();
  await second.goto("/workspace/focus");
  await second.getByRole("button", { name: "Resume" }).click();
  await expect(
    second.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await page.bringToFront();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Finish session" }).click();
  await expect(
    page.getByRole("heading", { name: "Scheduled break" }),
  ).toBeVisible();
  await expect(
    page.getByText("Check messages later", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await second.close();
});

test("counts through a disconnect and cancels a custom countdown without XP", async ({
  page,
  context,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/focus");
  await page.getByLabel("Subject").fill("Algorithms");
  await page.getByLabel("Timer mode").selectOption("custom");
  await page.getByLabel("Focus minutes").fill("10");
  await page.getByRole("button", { name: "Start focus" }).click();
  const timer = page.getByRole("timer", { name: "Time left" });
  await expect(timer).toBeVisible();
  const before = await timer.innerText();
  await context.setOffline(true);
  try {
    await expect(timer).not.toHaveText(before);
    await expect(
      page.getByRole("button", { name: "Finish session" }),
    ).toBeDisabled();
  } finally {
    await context.setOffline(false);
  }
  await page.reload();
  await expect(timer).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Cancel session" }).click();
  await expect(page.getByRole("listitem")).toContainText("cancelled");
  await page.getByRole("link", { name: "Rewards and streaks" }).click();
  await expect(
    page.getByRole("heading", { name: "0 XP", exact: true }),
  ).toBeVisible();
});
