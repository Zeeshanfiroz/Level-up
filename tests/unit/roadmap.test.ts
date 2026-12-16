import { expect, it } from "vitest";
import {
  suggest,
  validateDraft,
  windows,
  type Context,
} from "@/features/roadmap/model";

it("uses available windows and a shared capacity limit while retaining an omitted decision", () => {
  const day = "2027-02-01";
  const work = {
    key: "first",
    goalId: "first",
    taskId: null,
    title: "Study",
    minutes: 30,
    earliest: day,
    latest: day,
    daily: null,
    weekly: null,
    after: [],
  };
  const context: Context = {
    start: day,
    today: day,
    now: "08:00",
    capacity: 60,
    availability: [{ weekday: 1, from: "09:00", to: "12:00" }],
    busy: [
      {
        goalId: null,
        taskId: null,
        day,
        from: "09:00",
        to: "09:30",
        minutes: 30,
      },
    ],
    work: [work, { ...work, key: "second", goalId: "second" }],
  };
  const draft = suggest(context, []);
  expect(draft).toMatchObject([{ key: "first", from: "09:30", to: "10:00" }]);
  expect(validateDraft(context, draft)).toBeNull();
  expect(
    validateDraft(
      context,
      draft.map((i) => ({ ...i, to: "10:30" })),
    ),
  ).toContain("shared daily");
  expect(
    validateDraft(
      context,
      draft.map((i) => ({ ...i, to: "13:00" })),
    ),
  ).toContain("availability");
  const changed = suggest(
    context,
    draft.map((i) => ({ ...i, omitted: true })),
  );
  expect(changed.some((i) => i.key === "first" && i.omitted)).toBe(true);
  expect(changed.some((i) => i.key === "second" && !i.omitted)).toBe(true);
  expect(
    windows.safeParse([...context.availability, ...context.availability])
      .success,
  ).toBe(false);
});
