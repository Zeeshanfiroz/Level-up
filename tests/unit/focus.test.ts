import { it, expect } from "vitest";
import {
  clockText,
  elapsedAt,
  focusStart,
  focusChange,
} from "@/features/focus/model";

it("uses actual timestamps, clamps delayed countdowns and preserves pauses", () => {
  const timer = {
    elapsedMs: 15_000,
    runningSince: new Date(5000),
    targetMs: 60_000,
  };
  expect(elapsedAt(timer, 1000)).toBe(15_000);
  expect(elapsedAt(timer, 10_000)).toBe(20_000);
  expect(elapsedAt(timer, 180_000)).toBe(60_000);
  expect(elapsedAt({ ...timer, runningSince: null }, 180_000)).toBe(15_000);
  expect(clockText(elapsedAt({ ...timer, targetMs: null }, 100_000_000))).toBe(
    "24:00:00",
  );
  expect(clockText(3_723_100)).toBe("01:02:03");
});

it("rejects invalid durations, identity overrides and supplied elapsed time", () => {
  const id = crypto.randomUUID();
  const data = {
    id,
    subject: "Reading",
    mode: "custom",
    minutes: 25,
    taskId: null,
    breakMinutes: 5,
  };
  expect(focusStart.safeParse(data).success).toBe(true);
  for (const extra of [
    { minutes: 0 },
    { minutes: 241 },
    { mode: "pomodoro" },
    { userId: id },
    { elapsedMs: 300000 },
    { subject: "  " },
  ]) {
    expect(focusStart.safeParse({ ...data, ...extra }).success).toBe(false);
  }
  expect(
    focusChange.safeParse({ id, revision: 1, action: "finish", points: 50 })
      .success,
  ).toBe(false);
});
