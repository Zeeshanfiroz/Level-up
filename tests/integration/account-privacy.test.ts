import { randomUUID } from "node:crypto";
import { it, expect, afterAll } from "vitest";
import { getDatabase } from "@/server/db";
import { exportWorkspace } from "@/server/account-export";
import { createChallenge } from "@/server/challenges";
import { z } from "zod";

const db = getDatabase();
afterAll(() => db.$disconnect());

it("exports only owned data across page boundaries and cascades account removal without touching another workspace", async () => {
  const userId = randomUUID(),
    other = randomUUID(),
    id = randomUUID(),
    accountId = randomUUID();
  await db.user.createMany({
    data: [userId, other].map((id) => ({
      id,
      email: id + "@example.invalid",
      name: "Example",
    })),
  });
  try {
    await db.account.create({
      data: {
        id: randomUUID(),
        userId,
        accountId,
        providerId: "google",
        accessToken: "synthetic-restricted",
        idToken: "synthetic-restricted",
        refreshToken: "synthetic-restricted",
      },
    });
    await db.session.create({
      data: {
        id: randomUUID(),
        token: "synthetic-restricted-" + randomUUID(),
        userId,
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    await db.task.createMany({
      data: Array.from({ length: 100 }, (_, i) => ({
        title: "Activity " + i,
        userId,
      })),
    });
    await db.task.create({
      data: { userId: other, title: "Private to another owner" },
    });
    expect(
      await createChallenge(db, userId, {
        id,
        mode: "personal",
        start: "2027-01-01",
        days: 11,
        title: "Learn piano",
        daysPlan: [{ day: 1, title: "Read music" }],
        tasks: [{ day: 2, title: "Read clefs" }],
        slots: [],
        targets: [],
      }),
    ).toBe(true);
    const text = await new Response(exportWorkspace(db, userId)).text();
    for (const redacted of [
      "synthetic-restricted",
      accountId,
      other,
      "Private to another owner",
      "accessToken",
      "refreshToken",
      "password",
      "userAgent",
    ])
      expect(text.includes(redacted)).toBe(false);
    const data = z
      .object({
        version: z.literal(1),
        tasks: z.array(z.object({ id: z.uuid() })),
        goals: z.array(z.object({ id: z.uuid() })),
        milestones: z.array(z.object({ title: z.string() })),
        goalVersions: z.array(z.unknown()),
        scheduleVersions: z.array(z.unknown()),
      })
      .parse(JSON.parse(text));
    expect(new Set(data.tasks.map((t) => t.id)).size).toBe(101);
    expect(data.goals).toEqual([{ id }]);
    expect(data.milestones).toEqual([{ title: "Read music" }]);
    expect(data.goalVersions).toHaveLength(1);
    expect(data.scheduleVersions).toHaveLength(1);
    await db.user.delete({ where: { id: userId } });
    expect(await db.session.count({ where: { userId } })).toBe(0);
    expect(await db.account.count({ where: { userId } })).toBe(0);
    expect(await db.task.count({ where: { userId } })).toBe(0);
    expect(await db.goalVersion.count({ where: { goalId: id } })).toBe(0);
    expect(await db.scheduleVersion.count({ where: { goalId: id } })).toBe(0);
    expect(await db.task.count({ where: { userId: other } })).toBe(1);
  } finally {
    await db.user.deleteMany({ where: { id: { in: [userId, other] } } });
  }
});
