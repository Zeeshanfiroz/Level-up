import { z } from "zod";

function validTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const settingsSchema = z.strictObject({
  timeZone: z.string().min(1).max(100).refine(validTimeZone),
  dailyMinutes: z.number().int().min(15).max(1440),
  theme: z.enum(["system", "light", "dark"]),
});

export type AccountSettings = z.infer<typeof settingsSchema>;

export const defaultSettings: Readonly<AccountSettings> = {
  timeZone: "UTC",
  dailyMinutes: 60,
  theme: "system",
};
