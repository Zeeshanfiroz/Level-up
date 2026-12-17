import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readAnalytics } from "@/server/analytics";
import { Analytics } from "@/features/analytics/report";

export const metadata = { title: "Analytics · LevelUp" };

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { timeZone } = await workspaceSettings();
  const days = (await searchParams).days === "30" ? 30 : 7;
  const db = getDatabase();
  const report = await readAnalytics(db, user.id, timeZone, new Date(), days);
  return <Analytics report={report} zone={timeZone} />;
}
