import { expect, it } from "vitest";
import { ratio, summarize, type Activity } from "@/features/analytics/model";

it("distinguishes missing history from zero activity and weights completion by scheduled items", () => {
  const row: Activity = {
    day: "2026-02-02",
    tracked: true,
    actual: 0,
    planned: 0,
    due: 0,
    done: 0,
    routines: 0,
    met: 0,
    completed: 0,
    xp: 0,
    recovery: false,
  };
  expect(summarize([row])).toMatchObject({
    completion: "—",
    consistency: "0%",
    bestFocus: null,
  });
  expect(ratio(0, 5)).toBe("0%");
  expect(
    summarize([
      { ...row, tracked: false },
      { ...row, due: 1, done: 1, completed: 1 },
      { ...row, routines: 3 },
      { ...row, actual: 1500 },
    ]),
  ).toMatchObject({
    completion: "25%",
    active: 2,
    tracked: 3,
    consistency: "67%",
    bestFocus: { actual: 1500 },
  });
});
