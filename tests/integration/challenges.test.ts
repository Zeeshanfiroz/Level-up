import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import {
  createChallenge,
  readChallenge,
  recordPractice,
  reviseSchedule,
  topicCoverage,
} from "@/server/challenges";
import { jobDays, jobSchedule, jobTargets } from "@/features/challenges/model";
import { readAnalytics } from "@/server/analytics";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("keeps ordinary goals unchanged and creates an owner-only, retry-safe challenge with revisioned schedules", async () => {
  const userId = randomUUID(),
    other = randomUUID(),
    id = randomUUID();
  await db.user.createMany({
    data: [userId, other].map((id) => ({
      id,
      name: "Test",
      email: id + "@example.invalid",
    })),
  });
  try {
    const original = await db.goal.create({
      data: { userId, title: "Read", start: new Date("2028-01-01") },
    });
    const plan = {
      id,
      mode: "job_ready",
      title: "My own plan",
      days: 30,
      start: "2028-02-20",
      daysPlan: jobDays.map((title, i) => ({ day: i + 1, title })),
      targets: jobTargets,
      slots: jobSchedule,
    };
    expect(await createChallenge(db, other, { ...plan, id: original.id })).toBe(
      false,
    );
    expect(await readChallenge(db, userId, original.id)).toBeNull();
    expect(
      await Promise.all([
        createChallenge(db, userId, plan),
        createChallenge(db, userId, plan),
      ]),
    ).toEqual([true, true]);
    const created = await db.goal.findUniqueOrThrow({
      where: { id },
      include: { _count: { select: { milestones: true, measures: true } } },
    });
    expect(created.deadline).toEqual(new Date("2028-03-20"));
    expect(created._count).toEqual({ milestones: 30, measures: 10 });
    expect(
      await db.milestone.findFirst({
        where: { goalId: id, due: new Date("2028-02-29") },
      }),
    ).toMatchObject({ title: jobDays[9] });
    expect(await db.timeBlock.count({ where: { userId } })).toBe(0);
    expect(await db.userSettings.findUnique({ where: { userId } })).toBeNull();
    expect(await readChallenge(db, other, id)).toBeNull();
    const edit = {
      id,
      revision: 1,
      slots: [{ title: "Own routine", from: "07:00", to: "07:20" }],
    };
    expect(await reviseSchedule(db, other, edit)).toBe(false);
    const results = await Promise.all([
      reviseSchedule(db, userId, edit),
      reviseSchedule(db, userId, edit),
    ]);
    expect(results.sort()).toEqual([false, true]);
    expect((await readChallenge(db, userId, id))?.schedules).toEqual([
      { revision: 2, slots: edit.slots },
      { revision: 1, slots: jobSchedule },
    ]);
    const today = "2028-02-29";
    const entry = {
      id: randomUUID(),
      goalId: id,
      title: "Traversal",
      day: "2028-02-26",
      details: {
        kind: "dsa",
        topic: "Trees",
        status: "attempted",
        platform: "Local",
        difficulty: "medium",
        review: today,
      },
    };
    expect(await recordPractice(db, other, entry, today)).toBe(false);
    expect(
      await recordPractice(db, userId, { ...entry, day: "2028-03-01" }, today),
    ).toBe(false);
    expect(await recordPractice(db, userId, entry, today)).toBe(true);
    expect(await recordPractice(db, userId, entry, today)).toBe(true);
    expect(
      await recordPractice(
        db,
        userId,
        {
          ...entry,
          id: randomUUID(),
          day: today,
          details: { ...entry.details, status: "solved" },
        },
        today,
      ),
    ).toBe(true);
    expect((await readChallenge(db, userId, id))?.entries).toHaveLength(2);
    expect(await topicCoverage(db, other, plan.start, today)).toEqual([]);
    const report = await readAnalytics(db, userId, "UTC", new Date(today), 7);
    expect(report.coverage).toEqual([{ topic: "trees", total: 1, solved: 1 }]);
    expect(report.rewards.xp).toBe(0);
    const personal = {
      ...plan,
      id: randomUUID(),
      mode: "personal",
      days: 90,
      slots: [],
      targets: [],
      daysPlan: [{ day: 90, title: "Final review" }],
    };
    expect(await createChallenge(db, userId, personal)).toBe(true);
    expect(
      await recordPractice(
        db,
        userId,
        { ...entry, id: randomUUID(), goalId: personal.id },
        today,
      ),
    ).toBe(false);
    expect(await db.goal.findUnique({ where: { id: original.id } })).toEqual(
      original,
    );
  } finally {
    await db.user.deleteMany({ where: { id: { in: [userId, other] } } });
  }
});
