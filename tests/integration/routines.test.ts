import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import { getDatabase } from "@/server/db";
import {
  createRoutine,
  readRoutines,
  recordRoutine,
  reviseRoutine,
} from "@/server/routines";
import type { RoutinePlanFields } from "@/features/routines/model";
const db = getDatabase();
afterAll(() => db.$disconnect());

it("retains past targets, deduplicates records and rejects another owner and stale schedule edits", async () => {
  const owner = randomUUID(),
    other = randomUUID();
  const today = "2024-02-29",
    now = new Date(today + "T12:00:00Z");
  const plan: RoutinePlanFields = {
    title: "Speaking practice",
    kind: "habit",
    unit: "minutes",
    target: 20,
    paused: false,
    anchor: "2024-02-28",
    frequency: "daily",
    interval: 1,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
  };
  const data = [owner, other].map((id) => ({
    id,
    name: "Synthetic",
    email: id + "@example.invalid",
  }));
  await db.user.createMany({ data });
  try {
    const { id } = await createRoutine(db, owner, "Asia/Kolkata", plan);
    const entry = {
      id,
      day: today,
      amount: 20,
      disposition: "recorded" as const,
    };
    expect(await recordRoutine(db, other, entry, now)).toBe(false);
    expect(
      await recordRoutine(db, owner, { ...entry, day: "2024-03-01" }, now),
    ).toBe(false);
    expect(
      await Promise.all([
        recordRoutine(db, owner, entry, now),
        recordRoutine(db, owner, entry, now),
      ]),
    ).toEqual([true, true]);
    expect(await db.routineEntry.count({ where: { routineId: id } })).toBe(1);
    expect(
      await reviseRoutine(
        db,
        owner,
        id,
        1,
        { ...plan, target: 40, title: "Longer practice" },
        now,
      ),
    ).toBe(true);
    expect(await reviseRoutine(db, owner, id, 1, plan, now)).toBe(false);
    const read = (day: string) => readRoutines(db, owner, day, undefined, now);
    expect((await read(today)).items[0]).toMatchObject({
      plan: { title: plan.title, target: 20 },
      status: "completed",
    });
    expect((await read("2024-03-01")).items[0]).toMatchObject({
      plan: { title: "Longer practice", target: 40 },
    });
    expect(
      await recordRoutine(
        db,
        owner,
        { ...entry, day: "2024-02-28", disposition: "skipped", amount: 0 },
        now,
      ),
    ).toBe(true);
    expect((await read("2024-02-28")).items[0]?.status).toBe("skipped");
    expect(
      await reviseRoutine(db, owner, id, 2, { ...plan, paused: true }, now),
    ).toBe(true);
    expect((await read("2024-03-01")).items[0]?.status).toBe("paused");
    expect(
      (await readRoutines(db, other, today, undefined, now)).items,
    ).toHaveLength(0);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [owner, other] } } });
  }
});
