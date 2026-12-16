import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import {
  isScheduled,
  scheduleFields,
  shiftDate,
} from "@/features/routines/schedule";
import type { Activity } from "@/features/analytics/model";

const iso = (date: Date) => date.toISOString().slice(0, 10);

// Walk only versions that intersect this window and reuse the recurrence engine.
async function includeRoutines(
  tx: Prisma.TransactionClient,
  userId: string,
  first: string,
  today: string,
  rows: Activity[],
) {
  let cursor: { routineId: string; effectiveFrom: Date } | undefined;
  const missions: { id: string; title: string }[] = [];
  const range = { gte: new Date(first), lte: new Date(today) };
  while (true) {
    const plans = await tx.routinePlan.findMany({
      where: {
        routine: { userId },
        paused: false,
        effectiveFrom: { lte: range.lte },
        OR: [{ until: null }, { until: { gt: range.gte } }],
      },
      orderBy: [{ routineId: "asc" }, { effectiveFrom: "asc" }],
      ...(cursor && { cursor: { routineId_effectiveFrom: cursor }, skip: 1 }),
      take: 100,
      include: {
        entries: {
          where: { day: range },
          select: { day: true, disposition: true, amount: true },
        },
      },
    });
    for (const plan of plans) {
      const schedule = scheduleFields.parse({
        ...plan,
        anchor: iso(plan.anchor),
      });
      const entries = new Map(plan.entries.map((e) => [iso(e.day), e]));
      const start = iso(plan.effectiveFrom),
        until = plan.until && iso(plan.until);
      for (const row of rows) {
        if (
          row.day < start ||
          (until && row.day >= until) ||
          !isScheduled(schedule, row.day)
        )
          continue;
        const entry = entries.get(row.day);
        if (entry?.disposition === "cancelled") continue;
        row.routines++;
        if (entry?.disposition === "recorded" && entry.amount >= plan.target)
          row.met++;
        else if (
          row.day === today &&
          entry?.disposition !== "skipped" &&
          missions.length < 5
        )
          missions.push({ id: plan.routineId, title: plan.title });
      }
    }
    const last = plans.at(-1);
    if (!last || plans.length < 100) break;
    cursor = { routineId: last.routineId, effectiveFrom: last.effectiveFrom };
  }
  return missions;
}

export async function dailyActivity(
  tx: Prisma.TransactionClient,
  userId: string,
  today: string,
  zone: string,
  days: 7 | 30,
) {
  const first = shiftDate(today, 1 - days);
  const rows = await tx.$queryRaw<Activity[]>`
    WITH dates AS (
      SELECT ${first}::date+n AS day FROM generate_series(0,${days}::int-1) n
    ), bounds AS (
      SELECT day,day::timestamp AT TIME ZONE ${zone} AS lo,(day+1)::timestamp AT TIME ZONE ${zone} AS hi FROM dates
    )
    SELECT b.day::text AS day, (u."createdAt" < (hi AT TIME ZONE 'UTC')) AS tracked,
      due.total AS due,due.done,0::int AS routines,0::int AS met,
      (SELECT count(*)::int FROM task WHERE "userId"=u.id
        AND "completedAt">=(lo AT TIME ZONE 'UTC') AND "completedAt"<(hi AT TIME ZONE 'UTC')) AS completed,
      COALESCE((SELECT sum(extract(epoch FROM least("end",hi)-greatest(start,lo))*1000)
        FROM time_block WHERE "userId"=u.id AND start<hi AND "end">lo),0)::float8 AS planned,
      COALESCE((SELECT sum("elapsedMs") FROM focus_session WHERE "userId"=u.id
        AND status='completed' AND "endedAt">=lo AND "endedAt"<hi),0)::float8 AS actual,
      COALESCE((SELECT sum(points) FROM reward_entry e WHERE e."userId"=u.id AND e.day=b.day),0)::float8 AS xp,
      EXISTS(SELECT 1 FROM recovery_day r WHERE r."userId"=u.id AND r.day=b.day) AS recovery
    FROM bounds b JOIN "user" u ON u.id=${userId}
    CROSS JOIN LATERAL (
      SELECT count(*)::int AS total,count("completedAt")::int AS done
      FROM task WHERE "userId"=u.id AND "dueDate"=b.day
    ) due ORDER BY b.day`;
  const missions = await includeRoutines(tx, userId, first, today, rows);
  for (const row of rows) {
    // Preserve dated imports and corrections even before the account was opened.
    row.tracked ||= Boolean(
      row.actual ||
      row.planned ||
      row.completed ||
      row.due ||
      row.met ||
      row.xp ||
      row.recovery,
    );
  }
  return { rows, missions, first };
}
