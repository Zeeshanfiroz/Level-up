import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("completes a subtask and moves an overdue task to today on request", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/tasks");
  await page.getByLabel("Task title").fill("Prepare for interview");
  await page.getByText("Planning details", { exact: true }).click();
  await page.getByLabel("Due date").fill("2024-02-29");
  await page.getByRole("button", { name: "Add task", exact: true }).click();
  await page.getByText("Checklist (0/0)", { exact: true }).click();
  await page.getByLabel("New subtask").fill("Review SQL joins");
  await page.getByRole("button", { name: "Add subtask" }).click();
  await page.getByRole("checkbox", { name: "Review SQL joins" }).check();
  await expect(
    page.getByText("Checklist (1/1)", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Move to today" }).click();
  await expect(page.getByRole("status")).toHaveText("Task moved to today.");
  await page.reload();
  await expect(
    page.getByText("Checklist (1/1)", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Move to today" })).toHaveCount(
    0,
  );
});
