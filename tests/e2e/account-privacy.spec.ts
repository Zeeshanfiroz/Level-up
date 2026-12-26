import { expect } from "@playwright/test";
import { test } from "./account-fixture";
import { readFile } from "node:fs/promises";
import { z } from "zod";

test.use({ trace: "off", screenshot: "off", video: "off" });

test("downloads private data, allows cancellation and revokes the deleted synthetic account", async ({
  page,
  context,
  signInToTestAccount,
}) => {
  await signInToTestAccount();
  const saved = await context.cookies();
  await page.goto("/workspace");
  await page.getByRole("button", { name: "Profile and settings" }).click();
  await page.getByRole("link", { name: "Data and privacy" }).click();
  await expect(
    page.getByRole("button", { name: "Download my data" }),
  ).toBeEnabled();
  const download = page.waitForEvent("download", { timeout: 15000 });
  await page.getByRole("button", { name: "Download my data" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("levelup-workspace.json");
  const content = await readFile(await file.path(), "utf8");
  expect(
    z
      .object({
        version: z.literal(1),
        tasks: z.array(z.unknown()),
        profile: z.object({ email: z.string().endsWith("@example.invalid") }),
      })
      .safeParse(JSON.parse(content)).success,
  ).toBe(true);
  expect(/accessToken|password|sessionToken/.test(content)).toBe(false);
  const button = page.getByRole("button", { name: "Delete my account" });
  await expect(button).toBeDisabled();
  await page.getByLabel("Type DELETE").fill("DELETE");
  page.once("dialog", (d) => d.dismiss());
  await button.click();
  await expect(button).toBeEnabled();
  page.once("dialog", (d) => d.accept());
  const reply = page.waitForResponse((r) =>
    r.url().endsWith("/api/account/privacy"),
  );
  await button.click();
  expect((await reply).status()).toBe(200);
  await expect(page).toHaveURL("/");
  await context.addCookies(saved);
  expect((await page.request.get("/api/account/settings")).status()).toBe(401);
  await page.goto("/workspace/privacy");
  await expect(page).toHaveURL(/\/sign-in$/);
});

test("rejects stale tabs, cross-origin requests and alternate deletion paths", async ({
  page,
  signInToTestAccount,
  baseURL,
}) => {
  const api = "/api/account/privacy";
  const headers = { origin: new URL(baseURL ?? page.url()).origin };
  const data = { action: "export", marker: "0".repeat(64) };
  expect((await page.request.post(api, { headers, data })).status()).toBe(401);
  await signInToTestAccount();
  await page.goto("/workspace/privacy");
  expect(
    (
      await page.request.post(api, {
        headers: { origin: "https://invalid.example" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await page.request.post(api, {
        headers,
        data: { ...data, action: "delete" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post(api, {
        headers,
        data: { ...data, userId: "other" },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post(api, {
        headers,
        data: { text: "a".repeat(2049) },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await page.request.post("/api/auth/delete-user", { headers, data: {} })
    ).status(),
  ).toBe(404);
  await signInToTestAccount();
  await page.getByLabel("Type DELETE").fill("DELETE");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete my account" }).click();
  await expect(page.getByRole("status")).toContainText("session changed");
  expect((await page.request.get("/api/account/settings")).status()).toBe(200);
});

test("an older session still opens the workspace but cannot export or delete", async ({
  page,
  signInToTestAccount,
}) => {
  await signInToTestAccount({ expiredFreshness: true });
  await page.goto("/workspace/privacy");
  await expect(page.getByRole("status")).toHaveText(
    "Sign in again to continue.",
  );
  await expect(
    page.getByRole("button", { name: "Download my data" }),
  ).toBeDisabled();
  await expect(page.getByLabel("Type DELETE")).toBeDisabled();
  expect((await page.request.get("/api/account/settings")).status()).toBe(200);
});

test("document CSP changes per request and permits the app's own scripts", async ({
  page,
}) => {
  const first = await page.goto("/");
  const policy = first?.headers()["content-security-policy"] ?? "";
  const script = policy
    .split(";")
    .find((s) => s.trim().startsWith("script-src"));
  expect(script).toContain("'strict-dynamic'");
  expect(script).not.toContain("'unsafe-inline'");
  expect(policy).toContain("frame-ancestors 'none'");
  const nonce = await page
    .locator("script[nonce]")
    .first()
    .evaluate(
      (e) =>
        e.getAttribute("nonce") || (e instanceof HTMLScriptElement && e.nonce),
    );
  expect(nonce).toBeTruthy();
  expect(script).toContain("'nonce-" + nonce + "'");
  const next = await page.reload();
  expect(next?.headers()["content-security-policy"]).not.toBe(policy);
});
