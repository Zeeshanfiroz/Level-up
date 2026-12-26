import { randomUUID } from "node:crypto";
import { expect, it, afterAll, vi } from "vitest";
import { getDatabase } from "@/server/db";
import { approveOutline } from "@/server/coach";
import { consult, reserveCall } from "@/server/coach-provider";
import { questions } from "@/features/coach/model";
import { steps } from "@/features/roadmap/model";
import { reviseRoadmap } from "@/server/roadmap";
import { roadmapContext } from "@/server/roadmap-context";
import { suggest } from "@/features/roadmap/model";

const db = getDatabase();
afterAll(() => db.$disconnect());
it("keeps coached goals atomic, honors individual deadlines and requires current schedule approval", async () => {
  const userId = randomUUID();
  await db.user.create({
    data: { id: userId, name: "Test", email: userId + "@example.invalid" },
  });
  try {
    const start = "2027-02-01",
      now = new Date(start + "T08:00Z");
    const input = {
      goal: "Learn guitar",
      id: randomUUID(),
      deadline: "2027-02-07",
      revision: 0,
      version: 0,
      breakMinutes: 5,
      tasks: [
        { title: "Tune", minutes: 20 },
        { title: "Practice", minutes: 25 },
      ],
      metric: { name: "Songs", unit: "songs", target: 3 },
      availability: [{ weekday: 1, from: "09:00", to: "11:00" }],
    };
    expect(
      await approveOutline(db, userId, { ...input, availability: [] }, now),
    ).toBeTruthy();
    expect(await db.goal.count({ where: { userId } })).toBe(0);
    expect(await approveOutline(db, userId, input, now)).toBeNull();
    expect(await approveOutline(db, userId, input, now)).toBeTruthy();
    expect(await db.goalMeasure.count({ where: { goal: { userId } } })).toBe(1);
    expect(await db.timeBlock.count({ where: { userId } })).toBe(0);
    const first = await db.planVersion.findFirstOrThrow({ where: { userId } });
    const items = steps.parse(first.items);
    expect(items.map((i) => i.from)).toEqual(["09:00", "09:25"]);
    const cmd = { action: "approve" as const, start, version: 1, items };
    expect(
      await reviseRoadmap(
        db,
        userId,
        {
          ...cmd,
          items: items.map((i, n) => (n ? { ...i, from: "09:20" } : i)),
        },
        now,
      ),
    ).toContain("break");
    expect(await reviseRoadmap(db, userId, cmd, now)).toBeNull();
    expect(await db.timeBlock.count({ where: { userId } })).toBe(2);
    const before = await db.timeBlock.findMany({
      where: { userId },
      orderBy: { start: "asc" },
    });
    expect(
      await reviseRoadmap(
        db,
        userId,
        { action: "replan", start, version: 2, items: [], breakMinutes: 10 },
        now,
      ),
    ).toBeNull();
    const proposed = steps.parse(
      (await db.planVersion.findFirstOrThrow({ where: { userId, version: 3 } }))
        .items,
    );
    expect(proposed[1]?.from).toEqual("09:30");
    expect(proposed[1]?.original?.from).toEqual("09:25");
    expect(
      await db.timeBlock.findMany({
        where: { userId },
        orderBy: { start: "asc" },
      }),
    ).toEqual(before);
    const approve = { ...cmd, version: 3, items: proposed };
    expect(
      await reviseRoadmap(
        db,
        userId,
        { ...approve, items: proposed.map((i) => ({ ...i, omitted: true })) },
        now,
      ),
    ).toContain("unchanged");
    expect(await reviseRoadmap(db, userId, approve, now)).toBeNull();
    const after = await db.timeBlock.findMany({
      where: { userId },
      orderBy: { start: "asc" },
    });
    expect(after.map((b) => b.id)).toEqual(before.map((b) => b.id));
    expect(after[1]?.start.toISOString()).toContain("09:30");
    await db.task.create({
      data: {
        userId,
        goalId: input.id,
        title: "Due today",
        dueDate: new Date(start),
        estimateMinutes: 25,
      },
    });
    await db.userSettings.update({
      where: { userId },
      data: { availability: [{ weekday: 2, from: "09:00", to: "10:00" }] },
    });
    const { context } = await roadmapContext(db, userId, start, now);
    expect(suggest(context, [])).toEqual([]);
  } finally {
    await db.user.delete({ where: { id: userId } });
  }
});
it("uses validated provider responses, local failure recovery and concurrent quota accounting", async () => {
  const userId = randomUUID();
  await db.user.create({
    data: { id: userId, name: "Test", email: userId + "@example.invalid" },
  });
  try {
    vi.stubEnv("LEVELUP_AI_ENABLED", "true");
    vi.stubEnv("LEVELUP_AI_KEY", "test-only");
    vi.stubEnv(
      "LEVELUP_AI_ENDPOINT",
      "https://provider.invalid/chat/completions",
    );
    vi.stubEnv("LEVELUP_AI_DAILY_LIMIT", "2");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({ question: "What have you read?" }),
              },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        Response.json({
          choices: [{ message: { content: '{"question":false}' } }],
        }),
      );
    vi.stubGlobal("fetch", fetcher);
    const query = () =>
      consult(db, userId, true, {
        data: { goal: "Read" },
        schema: questions,
        instruction: "Ask",
        fallback: () => ({ question: "Local question" }),
      });
    expect((await query()).value.question).toBe("What have you read?");
    expect((await query()).value.question).toBe("Local question");
    expect((await query()).source).toContain("limit");
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(
      (
        await Promise.all([
          reserveCall(db, userId, 3),
          reserveCall(db, userId, 3),
        ])
      ).filter(Boolean),
    ).toHaveLength(1);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await db.user.delete({ where: { id: userId } });
  }
});
