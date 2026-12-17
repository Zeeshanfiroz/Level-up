import "server-only";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import type { z } from "zod";
import { milestoneInput } from "@/features/planning/model";

// Serialize changes to a task's plan and date with goal range changes.
export function writePlanTask<T>(
  db: PrismaClient | Prisma.TransactionClient,
  userId: string,
  write: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  async function run(tx: Prisma.TransactionClient) {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    return write(tx);
  }
  return "$transaction" in db ? db.$transaction(run) : run(db);
}

export function taskDateAllowed(date: Date): Prisma.TaskWhereInput {
  return {
    OR: [
      { goalId: null },
      { goal: { challenge: null } },
      { goal: { challenge: { mode: "job_ready" } } },
      {
        goal: {
          start: { lte: date },
          OR: [{ deadline: null }, { deadline: { gte: date } }],
        },
      },
      { dueDate: date },
    ],
  };
}

export function addPlanTask(
  db: PrismaClient,
  userId: string,
  input: z.infer<typeof milestoneInput>,
) {
  const { id, goalId, title, due } = milestoneInput.parse(input);
  const dueDate = new Date(due);
  return writePlanTask(db, userId, async (tx) => {
    const goal = await tx.goal.findFirst({
      where: {
        id: goalId,
        userId,
        start: { lte: dueDate },
        OR: [{ deadline: null }, { deadline: { gte: dueDate } }],
      },
      select: { id: true },
    });
    if (!goal) return false;
    const existing = await tx.task.findUnique({
      where: { id },
      select: { userId: true, goalId: true },
    });
    if (existing)
      return existing.userId === userId && existing.goalId === goalId;
    await tx.task.create({ data: { id, userId, goalId, title, dueDate } });
    return true;
  });
}
