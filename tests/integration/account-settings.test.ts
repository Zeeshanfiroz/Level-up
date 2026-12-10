import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { defaultSettings } from "@/features/account/settings";
import { readSettings, saveSettings } from "@/server/account-settings";
import { getDatabase } from "@/server/db";

const db = getDatabase();
const rollback = new Error("Rollback test transaction");

afterAll(() => db.$disconnect());

describe("Account settings persistence", () => {
  it("isolates owners, updates a single record and cascades deletion", async () => {
    const a = randomUUID();
    const b = randomUUID();
    await expect(
      db.$transaction(async (tx) => {
        for (const id of [a, b]) {
          await tx.user.create({
            data: { id, email: `${id}@example.invalid`, name: "Test" },
          });
        }
        expect(await readSettings(tx, a)).toEqual(defaultSettings);
        const changed = {
          ...defaultSettings,
          dailyMinutes: 180,
          timeZone: "Asia/Kolkata",
        };
        expect(await saveSettings(tx, a, changed)).toEqual(changed);
        expect(await readSettings(tx, b)).toEqual(defaultSettings);
        await saveSettings(tx, a, { ...changed, dailyMinutes: 240 });
        expect(await tx.userSettings.count({ where: { userId: a } })).toBe(1);
        await tx.user.delete({ where: { id: a } });
        expect(
          await tx.userSettings.findUnique({ where: { userId: a } }),
        ).toBeNull();
        throw rollback;
      }),
    ).rejects.toBe(rollback);
    expect(await db.user.findUnique({ where: { id: b } })).toBeNull();
  });
});
