import { z } from "zod";
import { civilDate, shiftDate } from "@/features/routines/schedule";

export const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const windows = z
  .array(
    z.strictObject({
      weekday: z.number().int().min(0).max(6),
      from: clock,
      to: clock,
    }),
  )
  .max(28)
  .refine((rows) =>
    rows.every(
      (row, i) =>
        row.from < row.to &&
        !rows
          .slice(0, i)
          .some(
            (other) =>
              other.weekday === row.weekday &&
              other.from < row.to &&
              other.to > row.from,
          ),
    ),
  );
export const step = z.strictObject({
  key: z.string().min(1).max(90),
  goalId: z.uuid(),
  taskId: z.uuid().nullable(),
  title: z.string().trim().min(1).max(120),
  day: civilDate,
  from: clock,
  to: clock,
  edited: z.boolean(),
  omitted: z.boolean(),
  original: z
    .strictObject({
      id: z.uuid(),
      revision: z.number().int().positive(),
      day: civilDate,
      from: clock,
      to: clock,
    })
    .optional(),
});
export const steps = z
  .array(step)
  .max(100)
  .refine((items) => new Set(items.map((i) => i.key)).size === items.length);
export const dependencyInput = z
  .strictObject({
    taskId: z.uuid(),
    prerequisiteId: z.uuid(),
    remove: z.boolean(),
  })
  .refine((i) => i.taskId !== i.prerequisiteId);
export const roadmapInput = z.strictObject({
  action: z.enum(["replan", "generate", "save", "approve", "discard"]),
  version: z.number().int().nonnegative(),
  start: civilDate.refine((day) => day <= "9998-12-20"),
  items: steps,
  breakMinutes: z.number().int().min(0).max(60).optional(),
});
export type RoadmapInput = z.infer<typeof roadmapInput>;
export type Step = z.infer<typeof step>;
export type Availability = z.infer<typeof windows>;
export type Work = {
  key: string;
  goalId: string;
  taskId: string | null;
  title: string;
  minutes: number;
  after: string[];
  earliest: string;
  latest: string;
  daily: number | null;
  weekly: number | null;
};
export type Reservation = {
  goalId: string | null;
  taskId: string | null;
  day: string;
  from: string;
  to: string;
  minutes: number;
};
export type Context = {
  start: string;
  today: string;
  now: string;
  capacity: number;
  breakMinutes?: number;
  availability: Availability;
  busy: Reservation[];
  work: Work[];
};

export function minutes(time: string) {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}
function time(value: number) {
  return (
    String(Math.floor(value / 60)).padStart(2, "0") +
    ":" +
    String(value % 60).padStart(2, "0")
  );
}
export function weekday(day: string) {
  return new Date(day + "T00:00:00Z").getUTCDay();
}
function monday(day: string) {
  return shiftDate(day, -((weekday(day) + 6) % 7));
}
export function withinAvailability(
  availability: Availability,
  day: string,
  from: string,
  to: string,
) {
  return availability.some(
    (w) => w.weekday === weekday(day) && w.from <= from && w.to >= to,
  );
}
export function reserve(item: Step): Reservation {
  return { ...item, minutes: minutes(item.to) - minutes(item.from) };
}

export function problem(context: Context, booked: Reservation[], item: Step) {
  const work = context.work.find((w) => w.key === item.key);
  if (!work || work.taskId !== item.taskId || work.goalId !== item.goalId)
    return "This work changed or is no longer active.";
  const { day, from, to } = item;
  if (
    day < context.start ||
    day > shiftDate(context.start, 6) ||
    day < work.earliest ||
    day > work.latest ||
    day < context.today ||
    (day === context.today && from <= context.now)
  )
    return "Choose a future slot within the preview and goal dates.";
  if (from >= to || !withinAvailability(context.availability, day, from, to))
    return "Choose a time within your availability.";
  const duration = minutes(to) - minutes(from);
  const sameDay = booked.filter((b) => b.day === day);
  if (sameDay.some((b) => b.from < to && b.to > from))
    return "This time overlaps another booking.";
  const gap = context.breakMinutes ?? 0;
  if (
    gap &&
    sameDay.some(
      (b) =>
        minutes(b.from) < minutes(to) + gap &&
        minutes(b.to) + gap > minutes(from),
    )
  )
    return `Leave a ${gap}-minute break between blocks.`;
  if (sameDay.reduce((n, b) => n + b.minutes, 0) + duration > context.capacity)
    return "This exceeds your shared daily budget.";
  if (
    work.daily &&
    sameDay
      .filter((b) => b.goalId === work.goalId)
      .reduce((n, b) => n + b.minutes, 0) +
      duration >
      work.daily
  )
    return "This exceeds the goal’s daily target.";
  if (work.weekly) {
    const week = monday(day);
    const used = booked
      .filter(
        (b) =>
          b.goalId === work.goalId &&
          b.day >= week &&
          b.day <= shiftDate(week, 6),
      )
      .reduce((n, b) => n + b.minutes, 0);
    if (used + duration > work.weekly)
      return "This exceeds the goal’s weekly target.";
  }
  if (
    work.after.some(
      (id) =>
        !booked.some(
          (b) =>
            b.taskId === id && (b.day < day || (b.day === day && b.to <= from)),
        ),
    )
  )
    return "Schedule unfinished prerequisites first.";
  return null;
}

export const chronological = (a: Step, b: Step) =>
  (a.day + a.from).localeCompare(b.day + b.from);
export function validateDraft(context: Context, items: Step[]) {
  const booked = [...context.busy];
  for (const item of items.filter((i) => !i.omitted).sort(chronological)) {
    const warning = problem(context, booked, item);
    if (warning) return item.title + " · " + warning;
    booked.push(reserve(item));
  }
  return null;
}

function findSlot(
  context: Context,
  booked: Reservation[],
  work: Work,
): Step | null {
  for (let offset = 0; offset < 7; offset++) {
    const day = shiftDate(context.start, offset);
    if (day < work.earliest || day > work.latest) continue;
    for (const window of context.availability.filter(
      (w) => w.weekday === weekday(day),
    )) {
      let start = minutes(window.from);
      if (day === context.today)
        start = Math.max(start, minutes(context.now) + 1);
      const reservations = booked
        .filter((b) => b.day === day)
        .sort((a, b) => a.from.localeCompare(b.from));
      for (const b of reservations) {
        if (b.taskId && work.after.includes(b.taskId))
          start = Math.max(start, minutes(b.to));
      }
      const gap = context.breakMinutes ?? 0;
      for (const b of reservations) {
        if (minutes(b.from) >= start + work.minutes + gap) break;
        start = Math.max(start, minutes(b.to) + gap);
      }
      if (start + work.minutes > minutes(window.to)) continue;
      const item = {
        key: work.key,
        goalId: work.goalId,
        taskId: work.taskId,
        title: work.title,
        day,
        from: time(start),
        to: time(start + work.minutes),
        edited: false,
        omitted: false,
      };
      if (!problem(context, booked, item)) return item;
    }
  }
  return null;
}

export function suggest(context: Context, previous: Step[]) {
  const items = previous.filter((item) => item.edited || item.omitted);
  const booked = [
    ...context.busy,
    ...items.filter((i) => !i.omitted).map(reserve),
  ];
  const pending = context.work.filter(
    (w) => !items.some((i) => i.key === w.key),
  );
  while (items.length < 100 && pending.length) {
    const index = pending.findIndex((w) =>
      w.after.every((id) => booked.some((b) => b.taskId === id)),
    );
    if (index < 0) break;
    const [work] = pending.splice(index, 1);
    if (!work) break;
    const item = findSlot(context, booked, work);
    if (item) {
      items.push(item);
      booked.push(reserve(item));
    }
  }
  return items.sort(chronological);
}
