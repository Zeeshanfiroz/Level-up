import "server-only";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import {
  type Availability,
  type RoadmapInput,
  steps,
  suggest,
  validateDraft,
  type Step,
  chronological,
} from "@/features/roadmap/model";
import { roadmapContext } from "./roadmap-context";

const stale = "The plan changed. Refresh to review the latest version.";
export async function saveAvailability(
  db: PrismaClient,
  userId: string,
  availability: Availability,
  revision: number,
) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const settings = await tx.userSettings.findUnique({ where: { userId } });
    if ((settings?.availabilityRevision ?? 0) !== revision) return stale;
    const values = { availability, availabilityRevision: revision + 1 };
    await tx.userSettings.upsert({
      where: { userId },
      create: { userId, ...values },
      update: values,
    });
    return null;
  });
}

export async function changeDependency(
  db: PrismaClient,
  userId: string,
  taskId: string,
  prerequisiteId: string,
  remove: boolean,
) {
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
    const where = { userId, taskId, prerequisiteId };
    if (remove) {
      await tx.taskDependency.deleteMany({ where });
      return null;
    }
    const owned = await tx.task.count({
      where: {
        userId,
        id: { in: [taskId, prerequisiteId] },
        completedAt: null,
      },
    });
    if (owned !== 2)
      return "Choose two different open tasks in this workspace.";
    const [row] = await tx.$queryRaw<{ cycle: boolean }[]>`
      WITH RECURSIVE parents(id) AS (
        SELECT ${prerequisiteId}::uuid UNION
        SELECT d."prerequisiteId" FROM task_dependency d JOIN parents p ON p.id=d."taskId" WHERE d."userId"=${userId}
      ) SELECT EXISTS(SELECT 1 FROM parents WHERE id=${taskId}::uuid) AS cycle`;
    if (row?.cycle) return "That prerequisite would create a cycle.";
    await tx.taskDependency.createMany({ data: [where], skipDuplicates: true });
    return null;
  });
}

function reconcileDraft(previous: Step[], submitted: Step[]) {
  if (previous.length !== submitted.length) return null;
  const items: Step[] = [];
  for (const old of previous) {
    const next = submitted.find((item) => item.key === old.key);
    if (!next || next.goalId !== old.goalId || next.taskId !== old.taskId)
      return null;
    const changed =
      next.title !== old.title ||
      next.day !== old.day ||
      next.from !== old.from ||
      next.to !== old.to ||
      next.omitted !== old.omitted;
    items.push({
      ...old,
      title: next.title,
      day: next.day,
      from: next.from,
      to: next.to,
      omitted: next.omitted,
      edited: old.edited || changed,
    });
  }
  return items.sort(chronological);
}

export async function reviseRoadmap(
  db: PrismaClient,
  userId: string,
  command: RoadmapInput,
  now = new Date(),
) {
  return db.$transaction((tx) => planInTransaction(tx, userId, command, now), {
    timeout: 15000,
  });
}

export async function planInTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
  command: RoadmapInput,
  now: Date,
) {
  await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
  const current = await tx.planVersion.findFirst({
    where: { userId },
    orderBy: { version: "desc" },
  });
  if (command.version !== (current?.version ?? 0)) return stale;
  const draft = current?.status === "draft" ? current : null;
  const generating =
    command.action === "generate" || command.action === "replan";
  if ((!draft && !generating) || (draft && command.action === "replan"))
    return stale;
  const breakMinutes = draft?.breakMinutes ?? command.breakMinutes ?? 0;
  const previous = draft ? steps.parse(draft.items) : [];
  const edited = reconcileDraft(previous, command.items);
  if (!edited) return stale;
  const start = draft?.start.toISOString().slice(0, 10) ?? command.start;
  const version = command.version + 1;
  if (command.action === "discard" && draft) {
    await tx.planVersion.create({
      data: {
        userId,
        version,
        breakMinutes,
        status: "discarded",
        start: draft.start,
        items: previous,
        contextHash: draft.contextHash,
      },
    });
    return null;
  }
  const replan =
    command.action === "replan" || previous.some((i) => i.original);
  const { context, hash, zone, tooLarge, movable } = await roadmapContext(
    tx,
    userId,
    start,
    now,
    replan,
  );
  context.breakMinutes = breakMinutes;
  if (tooLarge)
    return "This preview supports 50 active goals, 100 open tasks, 50 prerequisites per task and 500 bookings. Narrow the active plan first.";
  if (!context.availability.length)
    return "Set your available hours before planning.";
  if (!draft && start < context.today) return "Start today or later.";
  if (replan && draft && hash !== draft.contextHash)
    return "Your bookings or work changed. Discard this replan and start a new one.";
  if (!generating && hash !== draft?.contextHash)
    return "Availability, work or bookings changed. Regenerate and review before approving.";
  if (replan && !movable.length)
    return "No upcoming task bookings to move. Use Preview roadmap to schedule new work.";
  const items = (generating ? suggest(context, edited) : edited).map((item) => {
    const block = movable.find((b) => b.taskId === item.taskId);
    if (!block) return item;
    const { id, revision, day, from, to } = block;
    return { ...item, original: { id, revision, day, from, to } };
  });
  const selected = items.filter((item) => !item.omitted);
  if (movable.some((b) => !selected.some((i) => i.original?.id === b.id)))
    return "Not all existing bookings fit. Keep each booked step included, expand your hours or reduce the break. Your calendar is unchanged.";
  const approval = command.action === "approve";
  if (approval) {
    if (!selected.length) return "Include at least one step before approval.";
    const error = validateDraft(context, items);
    if (error) return error;
    const slots = await tx.$queryRaw<
      { key: string; lo: Date; hi: Date; valid: boolean }[]
    >`
        WITH entries AS (SELECT key,(day||' '||"from")::timestamp AS a,(day||' '||"to")::timestamp AS b
          FROM jsonb_to_recordset(${JSON.stringify(selected)}::jsonb) AS t(key text,day text,"from" text,"to" text)),
        actual AS (SELECT *,a AT TIME ZONE ${zone} AS lo,b AT TIME ZONE ${zone} AS hi FROM entries)
        SELECT key,lo,hi,(hi-lo=b-a AND lo AT TIME ZONE ${zone}=a AND hi AT TIME ZONE ${zone}=b
          AND NOT EXISTS (SELECT 1 FROM time_block WHERE "userId"=${userId} AND start<hi AND "end">lo
             AND id NOT IN (SELECT value::uuid FROM jsonb_array_elements_text(${JSON.stringify(movable.map((b) => b.id))}::jsonb)))) AS valid FROM actual`;
    if (slots.length !== selected.length || slots.some((row) => !row.valid))
      return "A clock change or existing booking conflicts with this plan. Edit the time and try again.";
    const additions = [];
    for (const slot of slots) {
      const item = selected.find((i) => i.key === slot.key);
      if (!item) throw new Error("Missing preview step");
      const block = { title: item.title, start: slot.lo, end: slot.hi };
      if (item.original) {
        await tx.timeBlock.update({
          where: {
            id: item.original.id,
            userId,
            revision: item.original.revision,
          },
          data: { ...block, revision: { increment: 1 } },
        });
      } else
        additions.push({
          ...block,
          userId,
          goalId: item.goalId,
          taskId: item.taskId,
        });
    }
    if (additions.length) await tx.timeBlock.createMany({ data: additions });
  }
  await tx.planVersion.create({
    data: {
      userId,
      version,
      breakMinutes,
      status: approval ? "approved" : "draft",
      start: new Date(start + "T00:00:00Z"),
      items,
      contextHash: hash,
    },
  });
  return null;
}
