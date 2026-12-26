import { requireUser } from "@/server/session";
import { getDatabase } from "@/server/db";
import { coachConfig } from "@/server/coach-provider";
import { localDay, shiftDate } from "@/features/routines/schedule";
import { windows } from "@/features/roadmap/model";
import { Coach } from "@/features/coach/coach";
import { WeeklyCoach } from "@/features/coach/weekly";

export const metadata = { title: "AI Coach · LevelUp" };
export default async function CoachPage() {
  const { id: userId } = await requireUser();
  const db = getDatabase();
  const [settings, last] = await Promise.all([
    db.userSettings.findUnique({ where: { userId } }),
    db.planVersion.findFirst({
      where: { userId },
      orderBy: { version: "desc" },
      select: { version: true, status: true },
    }),
  ]);
  const zone = settings?.timeZone ?? "UTC",
    today = localDay(new Date(), zone);
  const available = Boolean(coachConfig());
  return (
    <main className="wrap max-w-3xl space-y-6">
      <header>
        <p className="eyebrow">Build a plan</p>
        <h1>AI Coach</h1>
      </header>
      <Coach
        available={available}
        draft={last?.status === "draft"}
        version={last?.version ?? 0}
        today={today}
        deadline={shiftDate(today, 13)}
        zone={zone}
        budget={settings?.dailyMinutes ?? 60}
        revision={settings?.availabilityRevision ?? 0}
        hours={windows.parse(settings?.availability ?? [])}
      />
      <WeeklyCoach available={available} />
    </main>
  );
}
