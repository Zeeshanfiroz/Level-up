import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import {
  defaultSettings,
  settingsSchema,
  type AccountSettings,
} from "@/features/account/settings";

type SettingsDatabase = Pick<PrismaClient, "userSettings">;

const select = { timeZone: true, dailyMinutes: true, theme: true } as const;

export async function readSettings(db: SettingsDatabase, userId: string) {
  const row = await db.userSettings.findUnique({
    where: { userId },
    select,
  });
  return row ? settingsSchema.parse(row) : { ...defaultSettings };
}

export async function saveSettings(
  db: SettingsDatabase,
  userId: string,
  settings: AccountSettings,
) {
  const data = settingsSchema.parse(settings);
  const row = await db.userSettings.upsert({
    where: { userId },
    create: { ...data, userId },
    update: data,
    select,
  });
  return settingsSchema.parse(row);
}
