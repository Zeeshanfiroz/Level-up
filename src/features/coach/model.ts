import { z } from "zod";
import {
  clock,
  steps,
  windows,
  minutes,
  type Step,
} from "@/features/roadmap/model";
import { civilDate, shiftDate } from "@/features/routines/schedule";

const title = z.string().trim().min(1).max(120);
export const brief = z.strictObject({
  goal: title,
  answer: z.string().trim().min(1).max(400),
  deadline: civilDate,
  minutes: z.number().int().min(5).max(120),
});
export const questions = z.strictObject({
  question: z.string().trim().min(5).max(240),
});
export const outline = z.strictObject({
  tasks: z
    .array(z.strictObject({ title, minutes: z.number().int().min(5).max(120) }))
    .min(1)
    .max(8),
});
export const recommendation = z.strictObject({
  advice: z.string().trim().min(5).max(400),
  breakMinutes: z.number().int().min(0).max(60),
});
export const edits = z.strictObject({
  changes: z
    .array(
      z.strictObject({
        step: z.number().int().min(1).max(100),
        day: civilDate,
        from: clock,
        to: clock,
        omitted: z.boolean(),
      }),
    )
    .max(20),
});
export const editRequest = z.strictObject({
  message: z.string().trim().min(1).max(300),
  items: steps,
  useAI: z.boolean(),
});
export const approval = z.strictObject({
  id: z.uuid(),
  goal: title,
  deadline: civilDate,
  tasks: outline.shape.tasks,
  metric: z
    .strictObject({
      name: z.string().trim().min(1).max(80),
      unit: z.string().trim().min(1).max(32),
      target: z.number().positive().max(1e9),
    })
    .nullable(),
  breakMinutes: z.number().int().min(0).max(60),
  availability: windows,
  revision: z.number().int().nonnegative(),
  version: z.number().int().nonnegative(),
});
export type Approval = z.infer<typeof approval>;
export type Brief = z.infer<typeof brief>;
export type Outline = z.infer<typeof outline>;
export type Edits = z.infer<typeof edits>;
export type Advice = z.infer<typeof recommendation>;

function topic(goal: string) {
  if (/run|fitness|exercise|marathon|strength|workout/i.test(goal))
    return {
      question:
        "What can you do comfortably now, and what equipment or time limits should we plan around?",
      actions: [
        "Check your starting point",
        "Complete an easy practice session",
        "Recover and note how it felt",
        "Repeat at a comfortable pace",
      ],
    };
  if (/study|exam|learn|course|language|read/i.test(goal))
    return {
      question:
        "Which topic is hardest right now, and what do you already know?",
      actions: [
        "Test what you know",
        "Study the weakest topic",
        "Practice without notes",
        "Review errors and retest",
      ],
    };
  return {
    question:
      "What have you already done, and what result would count as a win this week?",
    actions: [
      "Define the first deliverable",
      "Build a small first version",
      "Test it against your goal",
      "Improve and share the result",
    ],
  };
}
export function localQuestion(goal: string) {
  return { question: topic(goal).question };
}
export function localOutline(data: Brief) {
  const actions = topic(data.goal).actions;
  return {
    tasks: actions.map((action, i) => ({
      title: (action + " · " + (i === 1 ? data.answer : data.goal)).slice(
        0,
        120,
      ),
      minutes:
        i === 0 || i === 3
          ? Math.max(5, Math.floor(data.minutes / 2))
          : data.minutes,
    })),
  };
}

function time(n: number) {
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
// Local commands deliberately operate on one numbered step or an explicit "all".
export function localEdit(message: string, items: Step[]): Edits {
  const text = message.trim().toLowerCase();
  const number = text.match(/(?:step |#)(\d+)\b/);
  const all = /\ball\b/.test(text);
  const delta = text.match(
    /(\d{1,3})\s*(minutes?|mins?|hours?|hrs?)\s*(later|earlier)/,
  );
  const at = text.match(/\b(?:to|at) (\d{1,2}):(\d{2})\b/);
  const date = civilDate.safeParse(text.match(/\d{4}-\d{2}-\d{2}/)?.[0]).data;
  const skip = /^(?:skip|omit|remove)\b/.test(text);
  const next = /\b(?:next day|one day later)\b/.test(text);
  const changes: Edits["changes"] = [];
  if (
    (!number && !all) ||
    (!skip && !delta && !at && !date && !next) ||
    (all && items.length > 20)
  )
    return { changes };
  for (const [index, item] of items.entries()) {
    if (!all && index + 1 !== Number(number?.[1])) continue;
    const offset = delta
      ? Number(delta[1]) *
        (delta[2]?.startsWith("h") ? 60 : 1) *
        (delta[3] === "later" ? 1 : -1)
      : 0;
    if (at && (Number(at[1]) > 23 || Number(at[2]) > 59))
      return { changes: [] };
    const start = at
      ? Number(at[1]) * 60 + Number(at[2])
      : minutes(item.from) + offset;
    const end = start + minutes(item.to) - minutes(item.from);
    if (start < 0 || end >= 1440) return { changes: [] };
    changes.push({
      step: index + 1,
      day: date ?? (next ? shiftDate(item.day, 1) : item.day),
      from: time(start),
      to: time(end),
      omitted: skip || item.omitted,
    });
  }
  return { changes };
}
export function applyEdits(items: Step[], result: Edits) {
  if (
    !result.changes.length ||
    result.changes.some((c) => c.step > items.length || c.from >= c.to) ||
    new Set(result.changes.map((c) => c.step)).size !== result.changes.length
  )
    return null;
  return items.map((item, i) => {
    const change = result.changes.find((c) => c.step === i + 1);
    return change
      ? {
          ...item,
          day: change.day,
          from: change.from,
          to: change.to,
          omitted: change.omitted,
          edited: true,
        }
      : item;
  });
}
