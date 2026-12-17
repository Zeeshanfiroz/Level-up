import { civilDate, shiftDate } from "@/features/routines/schedule";

export type Timeline = { start: string; basis: "days" | "end"; value: string };

export function countDays(start: string, end: string) {
  if (
    !civilDate.safeParse(start).success ||
    !civilDate.safeParse(end).success ||
    end < start
  )
    return null;
  // Civil dates are independent of the user's UTC offset and daylight saving.
  return (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
}

export function endForDays(start: string, days: number) {
  const remaining = countDays(start, "9998-12-31");
  if (!remaining || !Number.isSafeInteger(days) || days < 1 || days > remaining)
    return null;
  return shiftDate(start, days - 1);
}

export function timelineValues(input: Timeline) {
  const { start, basis, value } = input;
  const end =
    basis === "end" ? value : (endForDays(start, Number(value)) ?? "");
  const days = countDays(start, end);
  return {
    end,
    days,
    daysText: basis === "days" ? value : (days?.toString() ?? ""),
  };
}
