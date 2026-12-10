import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });

test("copies a guest mission, edits it, filters completions and deletes it", async ({
  page,
  signInToTestAccount,
}) => {
  await page.goto("/guest");
  await page.getByLabel("New mission").fill("Practice arrays");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Practice arrays" }),
  ).toBeVisible();
  await signInToTestAccount();
  await page.goto("/workspace");
  await page.getByRole("link", { name: "My tasks" }).click();
  await page.getByText("Import guest tasks", { exact: true }).click();
  const importButton = page.getByRole("button", {
    name: "Import from this browser",
  });
  await importButton.click();
  await expect(page.getByRole("status")).toHaveText("Imported 1 task.");
  await importButton.click();
  await expect(page.getByRole("status")).toHaveText("Imported 0 tasks.");
  await page.getByRole("button", { name: "Edit Practice arrays" }).click();
  await page
    .getByRole("listitem")
    .getByLabel("Task title")
    .fill("Review binary search");
  await page.getByRole("button", { name: "Save changes" }).click();
  const done = page.getByRole("checkbox", { name: "Review binary search" });
  await done.check();
  await expect(done).toBeChecked();
  await page.getByRole("combobox", { name: "Status" }).selectOption("complete");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(done).toBeChecked();
  await page.reload();
  await expect(done).toBeChecked();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Delete Review binary search" })
    .click();
  await expect(done).toHaveCount(0);
  await page.goto("/guest");
  await expect(
    page.getByRole("checkbox", { name: "Practice arrays" }),
  ).toBeVisible();
});
