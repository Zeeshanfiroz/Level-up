import { expect, test } from "@playwright/test";

test("visitors can find sign-in, start a guest task in one tap and return to it", async ({
  page,
}) => {
  await page.goto("/");
  const signIn = page.getByRole("link", { name: "Sign in", exact: true });
  const guest = page.getByRole("link", { name: "Continue as a guest" });
  await expect(signIn).toBeInViewport();
  await signIn.click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await guest.click();
  await expect(signIn).toBeInViewport();
  await page.getByRole("button", { name: "Read 5 pages" }).click();
  const task = page.getByRole("checkbox", { name: "Read 5 pages" });
  await task.check();
  await signIn.click();
  await guest.click();
  await expect(task).toBeChecked();
});

test("guest input waits for storage and submit handlers on a slow connection", async ({
  page,
}) => {
  let resumeScripts: () => void = () => undefined;
  const scripts = new Promise<void>((resolve) => {
    resumeScripts = resolve;
  });
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await scripts;
    await route.continue();
  });
  const input = page.getByLabel("New mission");
  const add = page.getByRole("button", { name: "Add task" });
  try {
    await page.goto("/guest", { waitUntil: "commit" });
    await expect(input).toBeDisabled();
    await expect(add).toBeDisabled();
  } finally {
    resumeScripts();
  }
  await expect(input).toBeEnabled();
  await expect(add).toBeEnabled();
});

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
