import { randomUUID } from "node:crypto";
import { afterAll, it, expect } from "vitest";
import { createChallenge } from "@/server/challenges";
import { getDatabase } from "@/server/db";
import { saveGoal, linkGoal } from "@/server/planning";
import { addPlanTask } from "@/server/plan-tasks";
import { editTask } from "@/server/tasks";
import { carryTaskToToday } from "@/server/subtasks";

const db = getDatabase();
afterAll(() => db.$disconnect());

it("atomically saves the chosen dates, milestones and tasks without duplicating work or moving linked items silently", async () => {
  const userId = randomUUID(),
    other = randomUUID(),
    id = randomUUID();
  await db.user.createMany({
    data: [userId, other].map((id) => ({
      id,
      email: id + "@example.invalid",
      name: "Example",
    })),
  });
  try {
    const plan = {
      id,
      mode: "personal",
      start: "2028-02-28",
      title: "Board exam revision",
      days: 3,
      slots: [],
      targets: [],
      daysPlan: [{ day: 2, title: "Review algebra" }],
      tasks: [
        { day: 1, title: "Organize notes" },
        { day: 3, title: "Practice exam" },
      ],
    };
    expect(
      await createChallenge(db, userId, {
        ...plan,
        tasks: [{ day: 4, title: "Too late" }],
      }),
    ).toBe(false);
    expect(await db.goal.count({ where: { id } })).toBe(0);
    expect(
      await Promise.all([
        createChallenge(db, userId, plan),
        createChallenge(db, userId, plan),
      ]),
    ).toEqual([true, true]);
    const saved = await db.goal.findUniqueOrThrow({
      where: { id },
      include: { tasks: { orderBy: { dueDate: "asc" } }, milestones: true },
    });
    expect(saved.deadline).toEqual(new Date("2028-03-01"));
    expect(saved.tasks.map((t) => [t.title, t.dueDate])).toEqual([
      ["Organize notes", new Date("2028-02-28")],
      ["Practice exam", new Date("2028-03-01")],
    ]);
    expect(saved.milestones).toMatchObject([
      { title: "Review algebra", due: new Date("2028-02-29") },
    ]);
    expect(await db.timeBlock.count({ where: { userId } })).toBe(0);
    expect(await db.task.count({ where: { userId: other } })).toBe(0);
    const edit = {
      id,
      revision: saved.revision,
      start: plan.start,
      title: plan.title,
      dailyMinutes: null,
      weeklyMinutes: null,
      deadline: "2028-02-29",
    };
    expect(await saveGoal(db, userId, edit)).toBe(false);
    const task = {
      id: randomUUID(),
      title: "Revise",
      goalId: id,
      due: "2028-02-29",
    };
    expect(await addPlanTask(db, other, task)).toBe(false);
    expect(await addPlanTask(db, userId, { ...task, due: "2028-03-02" })).toBe(
      false,
    );
    expect(await addPlanTask(db, userId, task)).toBe(true);
    expect(await addPlanTask(db, userId, task)).toBe(true);
    expect(await db.task.count({ where: { goalId: id } })).toBe(3);
    expect(
      await editTask(db, userId, task.id, {
        title: "Revise",
        priority: "normal",
        tags: [],
        category: null,
        estimateMinutes: null,
        dueDate: "2028-02-27",
      }),
    ).toBe(0);
    expect(
      await carryTaskToToday(
        db,
        userId,
        task.id,
        task.due,
        "UTC",
        new Date("2028-03-05"),
      ),
    ).toBe(false);
    const later = await db.task.create({
      data: { title: "New term", userId, dueDate: new Date("2028-03-14") },
    });
    expect(await linkGoal(db, userId, id, "task", later.id, true)).toBe(false);
    expect(
      await saveGoal(db, userId, { ...edit, deadline: "2028-03-14" }),
    ).toBe(true);
    expect(await linkGoal(db, userId, id, "task", later.id, true)).toBe(true);
    expect(
      await db.challenge.findUnique({ where: { goalId: id } }),
    ).toMatchObject({ days: 16 });
    expect(await db.goalVersion.count({ where: { goalId: id } })).toBe(2);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [userId, other] } } });
  }
});
