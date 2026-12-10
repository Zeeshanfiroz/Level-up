CREATE TABLE "user_settings" (
    "userId" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'UTC',
    "dailyMinutes" INTEGER NOT NULL DEFAULT 60,
    "theme" TEXT NOT NULL DEFAULT 'system',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "user_settings_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "user_settings_daily_minutes_check" CHECK ("dailyMinutes" BETWEEN 15 AND 1440),
    CONSTRAINT "user_settings_theme_check" CHECK ("theme" IN ('system', 'light', 'dark'))
);

ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
