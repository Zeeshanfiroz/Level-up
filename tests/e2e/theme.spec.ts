import { expect, test } from "@playwright/test";

test("theme follows the device, supports overrides and persists across routes", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const theme = page.getByRole("combobox", { name: "Theme" });
  const background = () =>
    page
      .locator("body")
      .evaluate((body) => getComputedStyle(body).backgroundColor);
  await expect(theme).toHaveValue("system");
  const dark = await background();
  await theme.selectOption("light");
  await expect.poll(background).not.toBe(dark);
  const light = await background();
  await page.getByRole("link", { name: "Start planning" }).click();
  await page.reload();
  await expect(theme).toHaveValue("light");
  await expect.poll(background).toBe(light);
  const other = await context.newPage();
  await other.goto("/");
  await other.getByLabel("Theme").selectOption("dark");
  await expect(theme).toHaveValue("dark");
  await expect.poll(background).toBe(dark);
  await theme.focus();
  await page.keyboard.press("Home");
  await expect(theme).toHaveValue("system");
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(background).toBe(light);
});
