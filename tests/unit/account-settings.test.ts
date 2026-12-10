import { describe, expect, it } from "vitest";
import { defaultSettings, settingsSchema } from "@/features/account/settings";

describe("Account settings validation", () => {
  it("accepts defaults and a valid user time zone", () => {
    expect(settingsSchema.parse(defaultSettings)).toEqual(defaultSettings);
    expect(
      settingsSchema.safeParse({
        ...defaultSettings,
        timeZone: "Asia/Kolkata",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid durations, time zones and themes", () => {
    for (const value of [
      { dailyMinutes: 0 },
      { dailyMinutes: 1441 },
      { dailyMinutes: 60.5 },
      { timeZone: "Invalid/Zone" },
      { theme: "other" },
    ]) {
      expect(
        settingsSchema.safeParse({ ...defaultSettings, ...value }).success,
      ).toBe(false);
    }
  });

  it("rejects client ownership fields", () => {
    expect(
      settingsSchema.safeParse({ ...defaultSettings, userId: "other" }).success,
    ).toBe(false);
  });
});
