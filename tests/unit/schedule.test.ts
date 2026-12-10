import { expect, it } from "vitest";
import {
  isScheduled,
  localDay,
  shiftDate,
  type Schedule,
} from "@/features/routines/schedule";

const daily: Schedule = {
  anchor: "2024-02-28",
  frequency: "daily",
  interval: 1,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
};
it("keeps local calendar dates across DST, midnight and zone changes", () => {
  expect(localDay(new Date("2024-03-10T04:59:59Z"), "America/New_York")).toBe(
    "2024-03-09",
  );
  expect(localDay(new Date("2024-03-10T05:00:00Z"), "America/New_York")).toBe(
    "2024-03-10",
  );
  expect(localDay(new Date("2024-03-10T04:59:59Z"), "Asia/Kolkata")).toBe(
    "2024-03-10",
  );
  expect(localDay(new Date("2024-11-03T06:30:00Z"), "America/New_York")).toBe(
    "2024-11-03",
  );
  expect(shiftDate("2024-03-01", -1)).toBe("2024-02-29");
  expect(isScheduled(daily, "2024-02-29")).toBe(true);
  expect(isScheduled(daily, "2024-02-27")).toBe(false);
});
it("anchors alternate weeks on Monday and respects rest days", () => {
  const alternate: Schedule = {
    ...daily,
    frequency: "weekly",
    interval: 2,
    weekdays: [1, 3, 5],
  };
  expect(isScheduled(alternate, "2024-03-01")).toBe(true);
  expect(isScheduled(alternate, "2024-03-02")).toBe(false);
  expect(isScheduled(alternate, "2024-03-04")).toBe(false);
  expect(isScheduled(alternate, "2024-03-11")).toBe(true);
});
it("skips missing dates in monthly rules", () => {
  const last: Schedule = {
    ...daily,
    anchor: "2024-01-31",
    frequency: "monthly",
  };
  expect(isScheduled(last, "2024-02-29")).toBe(false);
  expect(isScheduled(last, "2024-03-31")).toBe(true);
});
