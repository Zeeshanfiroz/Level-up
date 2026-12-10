import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

export async function readGoalDetail(
  db: PrismaClient,
  userId: string,
  id: string,
  search: string,
  after: string | undefined,
) {
  const goal = await db.goal.findUnique({ where: { id, userId } });
  if (!goal) return null;
  const term = search.replace(/[\\%_]/g, "\\$&");
  const [milestones, tasks, routines] = await Promise.all([
    db.milestone.findMany({
      where: { goalId: id, ...(after && { id: { gt: after } }) },
      orderBy: { id: "asc" },
      take: 51,
    }),
    db.task.findMany({
      where: {
        userId,
        ...(term
          ? { title: { contains: term, mode: "insensitive" } }
          : { goalId: id }),
      },
      take: 26,
      orderBy: { id: "asc" },
      select: { id: true, title: true, goalId: true },
    }),
    db.routinePlan.findMany({
      where: {
        until: null,
        routine: { userId, ...(!term && { goalId: id }) },
        ...(term && { title: { contains: term, mode: "insensitive" } }),
      },
      orderBy: { routineId: "asc" },
      take: 26,
      select: {
        routineId: true,
        title: true,
        routine: { select: { goalId: true } },
      },
    }),
  ]);
  return {
    goal,
    milestones: milestones.slice(0, 50),
    moreMilestones: milestones.length > 50,
    links: [
      ...tasks.slice(0, 25).map((row) => ({ ...row, kind: "task" as const })),
      ...routines
        .slice(0, 25)
        .map((row) => ({
          id: row.routineId,
          title: row.title,
          goalId: row.routine.goalId,
          kind: "routine" as const,
        })),
    ],
    moreLinks: tasks.length > 25 || routines.length > 25,
  };
}
