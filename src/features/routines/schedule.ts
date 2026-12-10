import { z } from "zod";

export const civilDate = z.iso
  .date()
  .refine(
    (value) => value >= "1900-01-01" && value <= "9998-12-31",
    "Choose a date from 1900 onward.",
  );
export const scheduleFields = z.object({
  anchor: civilDate,
  frequency: z.enum(["daily", "weekly", "monthly"]),
  interval: z.number().int().min(1).max(365),
  weekdays: z
    .array(z.number().int().min(0).max(6))
    .min(1)
    .max(7)
    .refine((days) => new Set(days).size === days.length),
});
export type Schedule = z.infer<typeof scheduleFields>;

const dayMs = 86_400_000;

export function localDay(at: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(at);
  const part = (key: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === key)?.value;
  return civilDate.parse(`${part("year")}-${part("month")}-${part("day")}`);
}

export function shiftDate(day: string, amount: number) {
  const date = new Date(civilDate.parse(day) + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function isScheduled(schedule: Schedule, on: string) {
  if (on < schedule.anchor) return false;
  const date = new Date(on + "T00:00:00Z");
  if (!schedule.weekdays.includes(date.getUTCDay())) return false;
  const anchor = new Date(schedule.anchor + "T00:00:00Z");
  const diff = (date.getTime() - anchor.getTime()) / dayMs;
  switch (schedule.frequency) {
    case "daily":
      return diff % schedule.interval === 0;
    case "weekly": {
      const mondayOffset = (anchor.getUTCDay() + 6) % 7;
      return Math.floor((diff + mondayOffset) / 7) % schedule.interval === 0;
    }
    case "monthly": {
      const months =
        (date.getUTCFullYear() - anchor.getUTCFullYear()) * 12 +
        date.getUTCMonth() -
        anchor.getUTCMonth();
      return (
        date.getUTCDate() === anchor.getUTCDate() &&
        months % schedule.interval === 0
      );
    }
  }
}
