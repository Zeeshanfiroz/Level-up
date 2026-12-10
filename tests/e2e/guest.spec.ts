import { expect, test } from "@playwright/test";

test("guest missions persist after refresh and support undo", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Start planning" }).click();
  await expect(
    page.getByRole("heading", { name: "Daily missions" }),
  ).toBeVisible();
  await page.getByLabel("New mission").fill("Practice C++");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("checkbox", { name: "Practice C++" });
  await task.check();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "100");
  await page.reload();
  await expect(task).toBeChecked();
  await task.uncheck();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete Practice C++" }).click();
  await expect(task).toHaveCount(0);
});
