import "server-only";
import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { localDay } from "@/features/routines/schedule";
import { approval } from "@/features/coach/model";
import { planInTransaction } from "./roadmap";

class Conflict extends Error {}

// Save the confirmed goal and a draft together. Calendar approval is a separate action.
export async function approveOutline(
  db: PrismaClient,
  userId: string,
  input: unknown,
  now = new Date(),
) {
  const parsed = approval.safeParse(input);
  if (!parsed.success) return "Check the steps, target and available hours.";
  const data = parsed.data;
  try {
    return await db.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
        const settings = await tx.userSettings.findUnique({
          where: { userId },
        });
        const today = localDay(now, settings?.timeZone ?? "UTC");
        const last = await tx.planVersion.findFirst({
          where: { userId },
          orderBy: { version: "desc" },
        });
        if (data.deadline < today) return "Choose a deadline today or later.";
        if (last?.status === "draft")
          return "Review the current Planner draft before making another.";
        if (
          (last?.version ?? 0) !== data.version ||
          (settings?.availabilityRevision ?? 0) !== data.revision
        )
          return "Your plan changed. Refresh to review the latest version.";
        if (!data.availability.length) return "Choose when you are available.";
        const prefs = {
          availability: data.availability,
          availabilityRevision: data.revision + 1,
        };
        await tx.userSettings.upsert({
          where: { userId },
          create: { userId, ...prefs },
          update: prefs,
        });
        await tx.goal.create({
          data: {
            id: data.id,
            userId,
            title: data.goal,
            start: new Date(today),
            deadline: new Date(data.deadline),
            ...(data.metric && {
              measures: { create: { ...data.metric, id: randomUUID() } },
            }),
          },
        });
        const tasks = data.tasks.map((t) => ({
          id: randomUUID(),
          userId,
          goalId: data.id,
          title: t.title,
          estimateMinutes: t.minutes,
          dueDate: new Date(data.deadline),
        }));
        await tx.task.createMany({ data: tasks });
        // The outline is an ordered path. A later step needs the previous one.
        const links = tasks.flatMap((t, i) => {
          const previous = tasks[i - 1];
          return previous
            ? [{ userId, taskId: t.id, prerequisiteId: previous.id }]
            : [];
        });
        if (links.length) await tx.taskDependency.createMany({ data: links });
        const issue = await planInTransaction(
          tx,
          userId,
          {
            action: "generate",
            start: today,
            version: data.version,
            items: [],
            breakMinutes: data.breakMinutes,
          },
          now,
        );
        if (issue) throw new Conflict(issue);
        return null;
      },
      { timeout: 15000 },
    );
  } catch (e) {
    return e instanceof Conflict
      ? e.message
      : "Could not confirm this plan. Check Planner before retrying.";
  }
}
