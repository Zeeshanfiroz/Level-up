import { expect } from "@playwright/test";
import { test } from "./account-fixture";

test("records a note offline, reviews a completion on reconnect and reads weekly notes", async ({
  page,
  context,
  signInToTestAccount,
}) => {
  await signInToTestAccount({
    prepare: async (db, userId) => {
      await db.task.create({ data: { title: "Sketch", userId } });
      await db.timeBlock.create({
        data: {
          userId,
          title: "Sketch block",
          start: new Date(Date.now() + 60000),
          end: new Date(Date.now() + 900000),
        },
      });
    },
  });
  await page.goto("/workspace");
  const reminder = page.getByLabel("Remind me");
  // A block starting after local midnight belongs to tomorrow's page.
  if (new Date(Date.now() + 60000).getUTCDate() === new Date().getUTCDate()) {
    await reminder.selectOption("5");
    await expect(page.getByText(/Sketch block starts in/)).toBeVisible();
  }
  await context.setOffline(true);
  try {
    await expect(page.getByText(/Offline · Keep this page/)).toBeVisible();
    await page.getByLabel("Daily note").fill("Bring charcoal next time");
    await page.getByRole("button", { name: "Keep draft offline" }).click();
    await expect(page.getByText(/Draft kept in this tab/)).toBeVisible();
    await page
      .getByRole("button", { name: "Complete Sketch", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Confirm completion" }),
    ).toBeDisabled();
  } finally {
    await context.setOffline(false);
  }
  await page.getByRole("button", { name: "Confirm completion" }).click();
  await expect(page.getByText("Completion saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Daily note")).toHaveValue(
    "Bring charcoal next time",
  );
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("Note saved.")).toBeVisible();
  await page.getByRole("link", { name: "Progress", exact: true }).click();
  await page.getByText(/Daily notes · 1/).click();
  await expect(page.getByText("Bring charcoal next time")).toBeVisible();
  await page.getByRole("button", { name: "Review my week" }).click();
  await expect(page.getByText(/1 task completed/)).toBeVisible();
});
