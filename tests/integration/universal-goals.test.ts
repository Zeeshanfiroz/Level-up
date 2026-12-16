import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import { saveGoal, saveBlock, linkGoal, addMilestone } from "@/server/planning";
import { goalTime, saveMeasure } from "@/server/goal-measures";
import { readGoalDetail } from "@/server/goal-detail";
import { startFocus, updateFocus } from "@/server/focus";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("keeps dated metrics and focus attribution for an open goal and shares local-day capacity", async () => {
  const owner = randomUUID(),
    other = randomUUID(),
    id = randomUUID(),
    second = randomUUID();
  const today = "2026-11-01",
    zone = "America/New_York";
  const original = {
    id,
    start: "2026-01-01",
    title: "Hiking",
    priority: "high" as const,
    description: "Weekend hikes",
    dailyMinutes: 60,
    weeklyMinutes: null,
  };
  await db.user.createMany({
    data: [owner, other].map((id) => ({
      id,
      name: "Test",
      email: id + "@example.invalid",
    })),
  });
  try {
    expect(await saveGoal(db, owner, original)).toBe(true);
    expect(
      await saveGoal(db, owner, {
        ...original,
        id: second,
        title: "Woodworking",
      }),
    ).toBe(true);
    expect(
      await addMilestone(db, owner, {
        id: randomUUID(),
        goalId: id,
        title: "First trek",
        due: "2030-01-01",
      }),
    ).toBe(true);
    expect(
      await saveGoal(db, owner, { ...original, revision: 1, state: "paused" }),
    ).toBe(true);
    expect(
      await saveGoal(db, owner, {
        ...original,
        revision: 1,
        state: "completed",
      }),
    ).toBe(false);
    expect(
      await saveGoal(db, owner, { ...original, revision: 2, state: "active" }),
    ).toBe(true);
    const metric = {
      action: "measure" as const,
      id: randomUUID(),
      goalId: id,
      name: "Distance",
      unit: "km",
      target: 20,
    };
    expect(await saveMeasure(db, other, metric, today)).toBe(false);
    expect(await saveMeasure(db, owner, metric, today)).toBe(true);
    const reading = {
      action: "observe" as const,
      id: randomUUID(),
      measureId: metric.id,
      day: today,
      value: 7.5,
      target: 25,
    };
    expect(await saveMeasure(db, other, reading, today)).toBe(false);
    await Promise.all([
      saveMeasure(db, owner, reading, today),
      saveMeasure(db, owner, reading, today),
    ]);
    await saveMeasure(
      db,
      owner,
      { ...reading, id: randomUUID(), day: "2026-10-01", target: 20, value: 1 },
      today,
    );
    const detail = await readGoalDetail(db, owner, id, "", undefined);
    expect(detail?.goal.versions.map((v) => v.revision)).toEqual([3, 2, 1]);
    expect(detail?.goal.measures).toMatchObject([
      {
        target: 25,
        entries: [
          { value: 7.5, target: 25 },
          { value: 1, target: 20 },
        ],
      },
    ]);
    expect(await readGoalDetail(db, other, id, "", undefined)).toBeNull();
    const a = {
      id: randomUUID(),
      title: "Walk",
      goalId: id,
      start: today + "T08:00",
      end: today + "T08:45",
      revision: null,
    };
    const b = {
      ...a,
      id: randomUUID(),
      goalId: second,
      start: today + "T09:00",
      end: today + "T09:30",
    };
    expect(await saveBlock(db, owner, zone, a)).toBeNull();
    expect(await saveBlock(db, owner, zone, b)).toContain("75 minutes");
    expect(await db.timeBlock.count({ where: { userId: owner } })).toBe(1);
    expect(
      await saveBlock(db, owner, zone, {
        ...a,
        revision: 1,
        end: today + "T08:30",
      }),
    ).toBeNull();
    expect(await saveBlock(db, owner, zone, b)).toBeNull();
    const extra = {
      ...b,
      id: randomUUID(),
      start: today + "T10:00",
      end: today + "T10:15",
      allowOverBudget: true,
    };
    expect(await saveBlock(db, owner, zone, extra)).toBeNull();
    expect(
      await saveBlock(db, owner, zone, { ...extra, id: randomUUID() }),
    ).toContain("Time conflict");
    const task = await db.task.create({
      data: { userId: owner, title: "Hill walk", goalId: id },
    });
    const start = {
      id: randomUUID(),
      mode: "stopwatch" as const,
      subject: "Training",
      breakMinutes: 0,
      taskId: task.id,
    };
    expect(
      await startFocus(db, other, { ...start, taskId: null, goalId: id }),
    ).toBe("unavailable");
    expect(await startFocus(db, owner, { ...start, goalId: second })).toBe(
      "goal-conflict",
    );
    await startFocus(db, owner, start, () => new Date(today + "T13:00:00Z"));
    await linkGoal(db, owner, second, "task", task.id, true);
    await updateFocus(
      db,
      owner,
      { id: start.id, action: "finish", revision: 1 },
      zone,
      () => new Date(today + "T13:17:10Z"),
    );
    expect(await goalTime(db, owner, id, today, zone)).toMatchObject({
      planned: 1800000,
      actual: 1030000,
    });
    expect(await goalTime(db, owner, second, today, zone)).toMatchObject({
      planned: 2700000,
      actual: 0,
    });
    expect(await goalTime(db, other, id, today, zone)).toMatchObject({
      planned: 0,
      actual: 0,
    });
  } finally {
    await db.user.deleteMany({ where: { id: { in: [owner, other] } } });
  }
});
