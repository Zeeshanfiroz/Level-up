import "server-only";
import { reportFailure } from "./operations";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

type Page = { take: number; skip: number };
type Collection = (page: Page) => Promise<unknown[]>;

// List the allowed collections explicitly. Never serialize a session, verification
// row, or full authentication account. New collections need an ownership review.
function collections(
  tx: Prisma.TransactionClient,
  userId: string,
): Record<string, Collection> {
  const where = { userId },
    goal = { goal: where },
    challenge = { challenge: goal };
  const byId = { id: "asc" } as const;
  return {
    dailyNotes: (p) =>
      tx.dailyNote.findMany({ ...p, where, orderBy: { day: "asc" } }),
    tasks: (p) => tx.task.findMany({ ...p, where, orderBy: byId }),
    subtasks: (p) =>
      tx.subtask.findMany({ ...p, where: { task: where }, orderBy: byId }),
    dependencies: (p) =>
      tx.taskDependency.findMany({
        ...p,
        where,
        orderBy: [{ taskId: "asc" }, { prerequisiteId: "asc" }],
      }),
    routines: (p) => tx.routine.findMany({ ...p, where, orderBy: byId }),
    routinePlans: (p) =>
      tx.routinePlan.findMany({
        ...p,
        where: { routine: where },
        orderBy: [{ routineId: "asc" }, { effectiveFrom: "asc" }],
      }),
    routineEntries: (p) =>
      tx.routineEntry.findMany({
        ...p,
        where: { plan: { routine: where } },
        orderBy: [{ routineId: "asc" }, { day: "asc" }],
      }),
    goals: (p) => tx.goal.findMany({ ...p, where, orderBy: byId }),
    goalVersions: (p) =>
      tx.goalVersion.findMany({
        ...p,
        where: goal,
        orderBy: [{ goalId: "asc" }, { revision: "asc" }],
      }),
    milestones: (p) =>
      tx.milestone.findMany({ ...p, where: goal, orderBy: byId }),
    measures: (p) =>
      tx.goalMeasure.findMany({ ...p, where: goal, orderBy: byId }),
    readings: (p) =>
      tx.measureEntry.findMany({
        ...p,
        where: { measure: goal },
        orderBy: byId,
      }),
    calendar: (p) => tx.timeBlock.findMany({ ...p, where, orderBy: byId }),
    planVersions: (p) =>
      tx.planVersion.findMany({
        ...p,
        where,
        orderBy: { version: "asc" },
        select: {
          version: true,
          breakMinutes: true,
          status: true,
          start: true,
          items: true,
          createdAt: true,
        },
      }),
    challenges: (p) =>
      tx.challenge.findMany({ ...p, where: goal, orderBy: { goalId: "asc" } }),
    scheduleVersions: (p) =>
      tx.scheduleVersion.findMany({
        ...p,
        where: challenge,
        orderBy: [{ goalId: "asc" }, { revision: "asc" }],
      }),
    practiceEntries: (p) =>
      tx.practiceEntry.findMany({ ...p, where: challenge, orderBy: byId }),
    focusSessions: (p) =>
      tx.focusSession.findMany({ ...p, where, orderBy: byId }),
    rewards: (p) =>
      tx.rewardEntry.findMany({
        ...p,
        where,
        orderBy: [{ source: "asc" }, { sequence: "asc" }],
      }),
    achievements: (p) =>
      tx.earnedAchievement.findMany({ ...p, where, orderBy: { key: "asc" } }),
    recoveryDays: (p) =>
      tx.recoveryDay.findMany({ ...p, where, orderBy: { day: "asc" } }),
    personalRewards: (p) =>
      tx.personalReward.findMany({ ...p, where, orderBy: byId }),
  };
}

export function exportWorkspace(db: PrismaClient, userId: string) {
  const stream = new TransformStream<Uint8Array, Uint8Array>();
  const writer = stream.writable.getWriter();
  const encoder = new TextEncoder();
  const write = (chunk: string) => writer.write(encoder.encode(chunk));
  async function produce() {
    try {
      await db.$transaction(
        async (tx) => {
          const profile = await tx.user.findUniqueOrThrow({
            where: { id: userId },
            select: {
              id: true,
              name: true,
              email: true,
              emailVerified: true,
              image: true,
              createdAt: true,
              updatedAt: true,
              settings: true,
              coachUsage: { select: { day: true, requests: true } },
              accounts: {
                select: { providerId: true, createdAt: true },
                orderBy: { providerId: "asc" },
                take: 10,
              },
            },
          });
          const header = {
            format: "levelup-workspace",
            version: 1,
            exportedAt: new Date(),
            profile,
          };
          await write(JSON.stringify(header).slice(0, -1));
          const take = 100;
          for (const [key, read] of Object.entries(collections(tx, userId))) {
            await write("," + JSON.stringify(key) + ":[");
            for (let skip = 0; ; skip += take) {
              const batch = await read({ skip, take });
              if (batch.length)
                await write(
                  (skip ? "," : "") + JSON.stringify(batch).slice(1, -1),
                );
              if (batch.length < take) break;
            }
            await write("]");
          }
        },
        { isolationLevel: "RepeatableRead", timeout: 60_000 },
      );
      await write("}");
      await writer.close();
    } catch {
      reportFailure("account_export");
      await writer
        .abort(new Error("Export interrupted"))
        .catch(() => undefined);
    }
  }
  void produce();
  return stream.readable;
}
