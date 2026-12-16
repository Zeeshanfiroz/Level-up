import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import { readOverview, readAnalytics } from "@/server/analytics";
import { goalTime } from "@/server/goal-measures";
import { summarize } from "@/features/analytics/model";
import { createRoutine, recordRoutine } from "@/server/routines";

const db = getDatabase();
afterAll(() => db.$disconnect());

it("clips plans at local midnight across a DST change and counts only owned, completed active time", async () => {
  const userId = randomUUID(),
    other = randomUUID();
  const today = "2026-11-01",
    now = new Date("2026-11-02T04:55Z"),
    zone = "America/New_York";
  await db.user.createMany({
    data: [userId, other].map((id) => ({
      id,
      name: "Example",
      email: id + "@example.invalid",
      createdAt: new Date("2026-10-30T12:00Z"),
    })),
  });
  try {
    const goal = await db.goal.create({
      data: { userId, title: "Practice", start: new Date(today) },
    });
    const goalId = goal.id;
    await db.timeBlock.create({
      data: {
        userId,
        goalId,
        title: "Rehearse",
        start: new Date("2026-11-01T03:30Z"),
        end: new Date("2026-11-01T06:30Z"),
      },
    });
    const focus = {
      userId,
      goalId,
      subject: "Music",
      status: "completed",
      mode: "stopwatch",
      breakMinutes: 0,
      elapsedMs: 95000,
      startedAt: new Date("2026-11-02T04:00Z"),
      endedAt: new Date("2026-11-02T04:15Z"),
    };
    await db.focusSession.createMany({
      data: [
        { ...focus, id: randomUUID() },
        { ...focus, id: randomUUID(), status: "cancelled" },
        {
          ...focus,
          id: randomUUID(),
          userId: other,
          goalId: null,
          subject: "Private",
        },
      ],
    });
    const routine = await createRoutine(db, userId, zone, {
      anchor: "2026-10-30",
      frequency: "daily",
      interval: 1,
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      kind: "habit",
      title: "Warm up",
      unit: "quantity",
      target: 5,
      paused: false,
    });
    for (const [day, disposition, amount] of [
      ["2026-10-30", "cancelled", 0],
      ["2026-10-31", "skipped", 0],
      [today, "recorded", 5],
    ] as const) {
      await recordRoutine(
        db,
        userId,
        { id: routine.id, day, amount, disposition },
        now,
      );
    }
    await db.task.createMany({
      data: [
        { userId, title: "Read", dueDate: new Date(today), completedAt: now },
        { userId: other, title: "Private", dueDate: new Date(today) },
      ],
    });
    const report = await readAnalytics(db, userId, zone, now, 30);
    expect(report.rows).toHaveLength(30);
    expect(report.rows.at(-1)).toMatchObject({
      day: today,
      actual: 95000,
      planned: 9000000,
      completed: 1,
      due: 1,
      done: 1,
      routines: 1,
      met: 1,
    });
    expect(report.rows.at(-2)).toMatchObject({
      planned: 1800000,
      routines: 1,
      met: 0,
    });
    expect(report.rows.at(-3)?.routines).toBe(0);
    expect(report.rows.at(-4)?.tracked).toBe(false);
    expect(report.subjects).toEqual([{ subject: "Music", actual: 95000 }]);
    expect(report.goals).toMatchObject([
      { id: goalId, actual: 95000, planned: 10800000 },
    ]);
    expect(summarize(report.rows)).toMatchObject({
      completion: "67%",
      tracked: 3,
      actual: 95000,
    });
    const detail = await goalTime(db, userId, goalId, today, zone);
    expect(detail.actual).toBe(report.goals[0]?.actual);
    const home = await readOverview(db, userId, zone, now);
    expect(home.day).toEqual(report.rows.at(-1));
    expect(home.missions).toEqual([]);
    expect(home.tasks).toEqual([]);
    expect(home.blocks).toHaveLength(1);
    expect(home.goals).toMatchObject([{ title: "Practice" }]);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [userId, other] } } });
  }
});
