import "server-only";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { civilDate } from "@/features/routines/schedule";
import { progression } from "@/features/rewards/levels";

export async function rewardSummary(
  db: Prisma.TransactionClient,
  userId: string,
  today: string,
) {
  const day = civilDate.parse(today);
  const summary = await db.$queryRaw<
    {
      xp: bigint;
      longest: bigint;
      current: bigint;
      today_count: bigint;
      week_count: bigint;
      best_day: bigint;
    }[]
  >`
      WITH daily AS (
        SELECT day,sum(points) AS xp,sum(sign(points))::bigint AS completions
        FROM reward_entry WHERE "userId"=${userId} GROUP BY day
      ), dates AS (
        SELECT day,bool_or(earned) AS earned FROM (
          SELECT day,true AS earned FROM daily WHERE xp>0 AND day<=${day}::date
          UNION ALL SELECT day,false FROM recovery_day WHERE "userId"=${userId} AND day<=${day}::date
        ) activity GROUP BY day
      ), grouped AS (
        SELECT day,earned,day-(row_number() OVER (ORDER BY day))::int AS island FROM dates
      ), runs AS (
        SELECT max(day) AS last_day,count(*) FILTER (WHERE earned) AS length FROM grouped GROUP BY island
      )
      SELECT (SELECT COALESCE(sum(xp),0)::bigint FROM daily) AS xp,
        (SELECT COALESCE(max(completions),0) FROM daily WHERE day=${day}::date) AS today_count,
        (SELECT COALESCE(sum(completions),0)::bigint FROM daily
          WHERE day BETWEEN date_trunc('week',${day}::date)::date AND ${day}::date) AS week_count,
        (SELECT COALESCE(max(xp),0)::bigint FROM daily) AS best_day,
        COALESCE(max(length),0) AS longest,
        COALESCE(max(length) FILTER (WHERE last_day>=${day}::date-1),0) AS current FROM runs`;
  const row = summary[0];
  if (!row) throw new Error("Missing reward summary");
  const xp = Number(row.xp);
  return {
    xp,
    ...progression(xp),
    current: Number(row.current),
    longest: Number(row.longest),
    dailyCompletions: Number(row.today_count),
    weeklyCompletions: Number(row.week_count),
    bestDayXp: Number(row.best_day),
  };
}

export async function readRewards(
  db: PrismaClient,
  userId: string,
  today: string,
) {
  const [summary, history, achievements, recoveryDays, personalRewards] =
    await db.$transaction(
      async (tx) =>
        Promise.all([
          rewardSummary(tx, userId, today),
          tx.rewardEntry.findMany({
            where: { userId },
            orderBy: [
              { createdAt: "desc" },
              { source: "asc" },
              { sequence: "desc" },
            ],
            take: 20,
            select: { source: true, sequence: true, points: true, day: true },
          }),
          tx.earnedAchievement.findMany({
            where: { userId },
            orderBy: { earnedAt: "desc" },
            take: 10,
            select: { key: true, earnedAt: true },
          }),
          tx.recoveryDay.findMany({
            where: { userId },
            orderBy: { day: "desc" },
            take: 14,
            select: { day: true },
          }),
          tx.personalReward.findMany({
            where: { userId },
            orderBy: [{ threshold: "asc" }, { id: "asc" }],
            take: 50,
            select: { id: true, title: true, threshold: true, claimedAt: true },
          }),
        ]),
      { isolationLevel: "RepeatableRead" },
    );
  return { ...summary, history, achievements, recoveryDays, personalRewards };
}

export async function setRecoveryDay(
  db: PrismaClient,
  userId: string,
  day: string,
  today: string,
  enabled: boolean,
) {
  if (!civilDate.safeParse(day).success || day > today) return false;
  const date = new Date(day + "T00:00:00Z");
  if (enabled)
    await db.recoveryDay.createMany({
      data: [{ userId, day: date }],
      skipDuplicates: true,
    });
  else await db.recoveryDay.deleteMany({ where: { userId, day: date } });
  return true;
}
