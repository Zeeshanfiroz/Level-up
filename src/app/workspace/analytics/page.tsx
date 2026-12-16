import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readAnalytics } from "@/server/analytics";
import { readRewards } from "@/server/rewards";
import { Analytics } from "@/features/analytics/report";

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
  const rewards = await readRewards(db, user.id, report.today);
  return <Analytics report={report} rewards={rewards} zone={timeZone} />;
}
