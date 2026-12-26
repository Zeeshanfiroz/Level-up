import { expect } from "@playwright/test";
import { test } from "./account-fixture";

test.use({ trace: "off", screenshot: "off" });

test("workspace redirects a visitor and starts Google authorization", async ({
  page,
}) => {
  await page.goto("/workspace");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.route("https://accounts.google.com/**", (route) =>
    route.fulfill({ contentType: "text/plain", body: "Provider hand-off" }),
  );
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL(/^https:\/\/accounts\.google\.com\//);
  const parameters = new URL(page.url()).searchParams;
  expect(parameters.get("redirect_uri")).toBe(
    "http://127.0.0.1:3000/api/auth/callback/google",
  );
  expect(parameters.has("state")).toBe(true);
});

test("private preferences persist and sign-out revokes the session", async ({
  page,
  context,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  await page.goto("/workspace");
  await expect(
    page.getByRole("heading", { name: "Today", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Profile and settings" }).click();
  await page.getByLabel("Daily time budget (minutes)").fill("90");
  await page.getByLabel("Time zone", { exact: true }).fill("Asia/Kolkata");
  await page.getByLabel("Workspace theme").selectOption("dark");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByRole("status")).toHaveText("Settings saved.");
  await page.reload();
  await page.getByRole("button", { name: "Profile and settings" }).click();
  await expect(page.getByLabel("Daily time budget (minutes)")).toHaveValue(
    "90",
  );
  await expect(page.getByLabel("Workspace theme")).toHaveValue("dark");
  const cookies = await context.cookies();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await context.addCookies(cookies);
  await page.goto("/workspace");
  await expect(page).toHaveURL(/\/sign-in$/);
  await signInToTestAccount();
  await page.goto("/workspace");
  await page.getByRole("button", { name: "Profile and settings" }).click();
  await expect(page.getByLabel("Daily time budget (minutes)")).toHaveValue(
    "60",
  );
});
