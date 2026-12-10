import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("local account sign-up, settings, logout and login", async ({ page }) => {
  const email = `test-${randomUUID()}@example.com`;
  const password = `Test-${randomUUID()}`;
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Name").fill("Synthetic test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create local account" }).click();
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
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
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
      const response = await client.post("/api/auth/sign-up/email", {
        headers: { Origin: origin },
        data: {
          name: "Synthetic test",
          email: `test-${randomUUID()}@example.com`,
          password: `Test-${randomUUID()}`,
        },
      });
      expect(response.ok()).toBe(true);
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
