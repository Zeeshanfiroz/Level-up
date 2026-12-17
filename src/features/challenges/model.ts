import { z } from "zod";
import { endForDays } from "@/features/planning/dates";
import { civilDate } from "@/features/routines/schedule";
import { clock, minutes } from "@/features/roadmap/model";

export const jobDays = [
  "Write and debug a C++ program with loops, functions and input validation",
  "Choose STL containers and compare complexity with small examples",
  "Solve array traversal and prefix sum problems with edge cases",
  "Practice string transformations and explain an algorithm aloud",
  "Revise JavaScript scope, closures, promises and the event loop",
  "Model a small system with OOP and compare composition with inheritance",
  "Revisit difficult array and string problems and review week one",
  "Build a frequency map and solve a hashing problem",
  "Implement binary search, lower bounds and boundary tests",
  "Practice sorted pair searches with two pointers",
  "Trace fixed and variable sliding windows",
  "Build a React form using component state and accessible labels",
  "Normalize a small database and explain DBMS transactions",
  "Write SQL joins and aggregations and review week two",
  "Reverse a linked list and test cycles",
  "Implement a stack and solve a balanced brackets problem",
  "Practice queues and trace breadth-first traversal",
  "Draw recursion trees and test base cases",
  "Implement binary tree traversals and explain their space use",
  "Build a backend endpoint with validation and an integration test",
  "Explain processes, memory, DNS and HTTP and review week three",
  "Use a heap to solve a top-k problem",
  "Explain a greedy algorithm and try to disprove it with counterexamples",
  "Use backtracking to enumerate combinations and prune branches",
  "Traverse a graph and find connected components",
  "Compare memoization and tabulation for a basic dynamic programming problem",
  "Finish and test the project, prepare deployment steps and review privacy",
  "Tailor a resume with verifiable project outcomes and rehearse an introduction",
  "Run a timed assessment and a mock interview, then review mistakes",
  "Review job applications, record follow-ups and choose the next goal",
];
export const jobTargets = [
  { name: "DSA problems", unit: "problems", target: 100 },
  { name: "DSA practice", unit: "hours", target: 90 },
  { name: "Development", unit: "hours", target: 60 },
  { name: "English practice", unit: "hours", target: 30 },
  { name: "Core CS and SQL", unit: "hours", target: 30 },
  { name: "Aptitude", unit: "hours", target: 15 },
  { name: "Revision", unit: "hours", target: 15 },
  { name: "Deployed project", unit: "projects", target: 1 },
  { name: "Professional resume", unit: "resumes", target: 1 },
  { name: "Mock interviews", unit: "interviews", target: 5 },
];
export const jobSchedule = [
  { title: "English communication", from: "07:00", to: "08:00" },
  { title: "C++ and DSA", from: "09:00", to: "12:00" },
  { title: "Development", from: "14:00", to: "16:00" },
  { title: "Core CS and SQL", from: "17:00", to: "18:00" },
  { title: "Aptitude", from: "19:00", to: "19:30" },
  { title: "Revision and interview practice", from: "19:30", to: "20:00" },
];

const name = z.string().trim().min(1).max(120);
export const slotList = z
  .array(z.strictObject({ title: name, from: clock, to: clock }))
  .max(16)
  .refine((slots) =>
    slots.every(
      (s, i) =>
        s.from < s.to &&
        !slots.slice(0, i).some((t) => s.from < t.to && s.to > t.from),
    ),
  );
export type Slot = z.infer<typeof slotList>[number];
export function totalMinutes(slots: Slot[]) {
  return slots.reduce(
    (sum, slot) => sum + minutes(slot.to) - minutes(slot.from),
    0,
  );
}
const datedItem = z.strictObject({
  day: z.number().int().positive(),
  title: name,
});
export const challengeInput = z
  .strictObject({
    id: z.uuid(),
    mode: z.enum(["personal", "job_ready"]),
    title: name,
    start: civilDate,
    days: z.number().int().positive(),
    daysPlan: z.array(datedItem).max(100),
    tasks: z.array(datedItem).max(100).default([]),
    slots: slotList,
    targets: z
      .array(
        z.strictObject({
          name: z.string().trim().min(1).max(80),
          unit: z.string().trim().min(1).max(32),
          target: z.number().positive().max(1000000000),
        }),
      )
      .max(20),
  })
  .refine(
    (data) =>
      (data.mode === "personal" ||
        (data.days === 30 && data.daysPlan.length > 0)) &&
      endForDays(data.start, data.days) !== null &&
      [...data.daysPlan, ...data.tasks].every((m) => m.day <= data.days),
  );
export type ChallengeInput = z.infer<typeof challengeInput>;
export const scheduleChange = z.strictObject({
  id: z.uuid(),
  revision: z.number().int().positive(),
  slots: slotList,
});
