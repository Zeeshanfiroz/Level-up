import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { respectAuthQuota } from "./auth-rate-limit";

test.setTimeout(150000);

async function submitAuth(page: Page, endpoint: string, button: string) {
  const result = await respectAuthQuota(
    async () => {
      const pending = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === endpoint &&
          response.request().method() === "POST",
      );
      await page.getByRole("button", { name: button, exact: true }).click();
      return pending;
    },
    async () => {
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(
        "Too many requests. Wait a moment and try again.",
      );
    },
  );
  expect(result.ok(), `Authentication HTTP ${result.status()}`).toBe(true);
}

test("local account sign-up, settings, logout and login", async ({ page }) => {
  const email = `test-${randomUUID()}@example.com`;
  const password = `Test-${randomUUID()}`;
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Name").fill("Synthetic test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await submitAuth(page, "/api/auth/sign-up/email", "Create local account");
  await expect(page).toHaveURL(/\/account$/);
  await page.getByLabel("Time zone").fill("Asia/Kolkata");
  await page.getByLabel("Daily capacity (minutes)").fill("180");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByRole("status")).toHaveText("Settings saved.");
  await page.reload();
  await expect(page.getByLabel("Daily capacity (minutes)")).toHaveValue("180");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await page.request.get("/api/account/settings")).status()).toBe(401);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await submitAuth(page, "/api/auth/sign-in/email", "Sign in");
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByLabel("Daily capacity (minutes)")).toHaveValue("180");
});

test("signed-in API rejects foreign origins and injected ownership", async ({
  request,
  playwright,
}) => {
  const origin = "http://127.0.0.1:3000";
  const other = await playwright.request.newContext({ baseURL: origin });
  const settings = { timeZone: "UTC", dailyMinutes: 120, theme: "system" };
  try {
    for (const client of [request, other]) {
      const data = {
        name: "Synthetic test",
        email: `test-${randomUUID()}@example.com`,
        password: `Test-${randomUUID()}`,
      };
      const response = await respectAuthQuota(() =>
        client.post("/api/auth/sign-up/email", {
          headers: { Origin: origin },
          data,
        }),
      );
      expect(response.ok(), `Sign-up HTTP ${response.status()}`).toBe(true);
    }
    const endpoint = "/api/account/settings";
    expect(
      (
        await request.put(endpoint, {
          headers: { Origin: "https://example.invalid" },
          data: settings,
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await request.put(endpoint, {
          headers: { Origin: origin },
          data: { ...settings, userId: "other" },
        })
      ).status(),
    ).toBe(400);
    const saved = await request.put(endpoint, {
      headers: { Origin: origin },
      data: settings,
    });
    expect(saved.status()).toBe(200);
    expect(await saved.json()).toEqual(settings);
    const isolated = await other.get(endpoint);
    expect(isolated.status()).toBe(200);
    expect(await isolated.json()).toEqual({
      timeZone: "UTC",
      dailyMinutes: 60,
      theme: "system",
    });
  } finally {
    await other.dispose();
  }
});
