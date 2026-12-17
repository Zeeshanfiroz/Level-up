import { expect } from "@playwright/test";
import { test } from "./account-fixture";
test.use({ trace: "off", screenshot: "off" });
test("plans an exam around custom dates without losing edits when the range shrinks", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/goals");
  await page.getByRole("link", { name: "Create a personal plan" }).click();
  await expect(page.getByText(/Job-Ready|DSA|interview/i)).toHaveCount(0);
  await page.getByLabel("Plan title").fill("Prepare for board exams");
  await page.getByLabel("Start date").fill("2028-02-28");
  const days = page.getByLabel("Number of days");
  const end = page.getByLabel("End date");
  await days.fill("123");
  await expect(end).toHaveValue("2028-06-29");
  await end.fill("2028-03-01");
  await expect(days).toHaveValue("3");
  await page.getByRole("button", { name: "Add milestone" }).click();
  await page.getByLabel("Milestone day 1").fill("2");
  await page.getByLabel(/^Milestone 1 ·/).fill("Algebra complete");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task day 1").fill("3");
  await page.getByLabel(/^Task 1 ·/).fill("Take a mock exam");
  await days.fill("2");
  await expect(page.getByText(/Choose a day between 1 and 2/)).toBeVisible();
  await expect(page.getByLabel("Task 1", { exact: true })).toHaveValue(
    "Take a mock exam",
  );
  await end.fill("2028-03-01");
  await page.getByRole("button", { name: "Create plan" }).click();
  await expect(
    page.getByRole("heading", { name: "Prepare for board exams" }),
  ).toBeVisible();
  await expect(page.getByText(/Algebra complete · 2028-02-29/)).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Take a mock exam" }),
  ).toBeVisible();
  await page.getByText("New task for this goal").click();
  await page.getByLabel("Task title").fill("Review mistakes");
  await page.getByLabel("Task due date").fill("2028-03-01");
  await page.getByRole("button", { name: "Save task to goal" }).click();
  await page.getByRole("link", { name: "Review mistakes" }).click();
  await expect(
    page.getByRole("checkbox", { name: "Review mistakes" }),
  ).toBeVisible();
});

test("keeps open-ended goals and accepts a one-day personal plan without preset activities", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace/goals/challenges?mode=personal");
  await page.getByLabel("Plan title").fill("Finish a painting");
  await page.getByLabel("Start date").fill("2028-01-02");
  await page.getByLabel("Number of days").fill("1");
  await expect(page.getByLabel("End date")).toHaveValue("2028-01-02");
  await page.getByRole("button", { name: "Create plan" }).click();
  await expect(
    page.getByRole("heading", { name: "Finish a painting" }),
  ).toBeVisible();
  await expect(
    page.getByText(/^2028-01-02 – 2028-01-02 .* · 1 day$/),
  ).toBeVisible();
  await page.getByText("Edit goal", { exact: true }).click();
  await page.getByLabel("Number of days").fill("14");
  await expect(page.getByLabel("Deadline")).toHaveValue("2028-01-15");
  await page.getByRole("button", { name: "Save goal" }).click();
  await expect(
    page.getByText(/^2028-01-02 – 2028-01-15 .* · 14 days$/),
  ).toBeVisible();
  await page.getByLabel("Deadline").fill("");
  await page.getByRole("button", { name: "Save goal" }).click();
  await expect(page.getByText(/^2028-01-02 – Open-ended/)).toBeVisible();
});
