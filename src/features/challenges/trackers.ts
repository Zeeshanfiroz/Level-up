import { z } from "zod";
import { civilDate } from "@/features/routines/schedule";

export const trackerNames = {
  dsa: "DSA problem",
  speaking: "English speaking",
  project: "Project milestone",
  core: "Core CS interview preparation",
  aptitude: "Aptitude practice",
  assessment: "Coding assessment",
  interview: "Mock interview",
  application: "Job application",
} as const;
const title = z.string().trim().min(1).max(120);
const minutes = z.number().int().min(1).max(1440);
const score = z.number().int().min(1).max(5);
const outcome = z.enum(["planned", "practicing", "complete"]);
const counts = {
  attempts: z.number().int().min(1).max(10000),
  correct: z.number().int().min(0).max(10000),
};
export const practiceDetails = z
  .discriminatedUnion("kind", [
    z.strictObject({
      kind: z.literal("dsa"),
      topic: title,
      difficulty: z.enum(["easy", "medium", "hard"]),
      platform: title,
      status: z.enum(["attempted", "solved", "revise"]),
      review: civilDate.nullable(),
    }),
    z.strictObject({ kind: z.literal("speaking"), minutes, score }),
    z.strictObject({ kind: z.literal("project"), status: outcome }),
    z.strictObject({ kind: z.literal("core"), status: outcome, score }),
    z.strictObject({ kind: z.literal("aptitude"), ...counts }),
    z.strictObject({ kind: z.literal("assessment"), ...counts, minutes }),
    z.strictObject({ kind: z.literal("interview"), minutes, score }),
    z.strictObject({
      kind: z.literal("application"),
      status: z.enum(["saved", "applied", "interview", "offer", "closed"]),
      review: civilDate.nullable(),
    }),
  ])
  .refine((v) => !("attempts" in v) || v.correct <= v.attempts);

export const practiceInput = z.strictObject({
  id: z.uuid(),
  goalId: z.uuid(),
  day: civilDate,
  title,
  details: practiceDetails,
});
export type Practice = z.infer<typeof practiceDetails>;
export function describePractice(d: Practice) {
  const review = "review" in d && d.review ? " · Follow up " + d.review : "";
  switch (d.kind) {
    case "dsa":
      return [d.topic, d.platform, d.difficulty, d.status].join(" · ") + review;
    case "speaking":
    case "interview":
      return d.minutes + " min · Self-rating " + d.score + "/5";
    case "project":
      return d.status;
    case "core":
      return d.status + " · Confidence " + d.score + "/5";
    case "aptitude":
    case "assessment":
      return (
        d.correct +
        "/" +
        d.attempts +
        " · " +
        Math.round((100 * d.correct) / d.attempts) +
        "% accuracy" +
        ("minutes" in d ? " · " + d.minutes + " min" : "")
      );
    case "application":
      return d.status + review;
  }
}
