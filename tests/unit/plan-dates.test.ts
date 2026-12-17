import { expect, it } from "vitest";
import {
  countDays,
  endForDays,
  timelineValues,
} from "@/features/planning/dates";
import { challengeInput } from "@/features/challenges/model";

it("converts inclusive civil dates in both directions without DST or leap-year drift", () => {
  expect(countDays("2027-03-14", "2027-03-14")).toBe(1);
  expect(countDays("2027-03-13", "2027-03-15")).toBe(3);
  expect(countDays("2028-02-28", "2028-03-01")).toBe(3);
  expect(endForDays("2028-02-28", 2)).toBe("2028-02-29");
  expect(countDays("2027-01-04", "2027-01-03")).toBeNull();
  expect(countDays("2027-02-29", "2027-03-05")).toBeNull();
  expect(endForDays("9998-12-31", 2)).toBeNull();
  for (const days of [1, 7, 17, 30, 60, 90, 180, 366, 1095]) {
    const { end } = timelineValues({
      start: "2027-11-06",
      basis: "days",
      value: String(days),
    });
    expect(
      timelineValues({ start: "2027-11-06", basis: "end", value: end }).days,
    ).toBe(days);
  }
});

it("allows arbitrary plan lengths with no seeded work and rejects any item outside the selected days", () => {
  const data = {
    id: crypto.randomUUID(),
    mode: "personal",
    days: 137,
    start: "2027-01-01",
    title: "Build a greenhouse",
    slots: [],
    targets: [],
    daysPlan: [],
    tasks: [],
  };
  expect(challengeInput.safeParse(data).success).toBe(true);
  for (const days of [0, -1, 2.5, Number.MAX_SAFE_INTEGER]) {
    expect(challengeInput.safeParse({ ...data, days }).success).toBe(false);
  }
  for (const kind of ["tasks", "daysPlan"]) {
    for (const day of [0, -1, 0.5, 138])
      expect(
        challengeInput.safeParse({
          ...data,
          [kind]: [{ day, title: "Prepare" }],
        }).success,
      ).toBe(false);
    expect(
      challengeInput.safeParse({
        ...data,
        [kind]: [{ day: 137, title: "Review" }],
      }).success,
    ).toBe(true);
  }
});
