import { expect, test } from "@playwright/test";

test("account settings reject anonymous reads and writes", async ({
  request,
}) => {
  const path = "/api/account/settings";
  const read = await request.get(path);
  expect(read.status()).toBe(401);
  expect(await read.json()).toEqual({ error: "UNAUTHENTICATED" });
  expect(read.headers()["cache-control"]).toBe("private, no-store");
  const write = await request.put(path, {
    data: { timeZone: "UTC", dailyMinutes: 60, theme: "system" },
  });
  expect(write.status()).toBe(401);
  expect(await write.json()).toEqual({ error: "UNAUTHENTICATED" });
});
