import { expect, it } from "vitest";
import {
  jobDays,
  jobSchedule,
  jobTargets,
  slotList,
  totalMinutes,
  challengeInput,
} from "@/features/challenges/model";
import {
  practiceDetails,
  describePractice,
} from "@/features/challenges/trackers";

it("keeps the job-ready defaults in the optional template and rejects conflicting or invalid previews", () => {
  expect(jobDays).toHaveLength(30);
  expect(jobTargets).toHaveLength(10);
  expect(totalMinutes(jobSchedule)).toBe(480);
  expect(slotList.safeParse(jobSchedule).success).toBe(true);
  expect(
    slotList.safeParse([
      ...jobSchedule,
      { title: "Late breakfast", from: "07:30", to: "08:15" },
    ]).success,
  ).toBe(false);
  const data = {
    id: crypto.randomUUID(),
    start: "2028-02-20",
    days: 60,
    mode: "personal",
    title: "Swim",
    slots: [],
    targets: [],
    daysPlan: [{ day: 60, title: "Final lap" }],
  };
  expect(challengeInput.safeParse(data).success).toBe(true);
  expect(challengeInput.safeParse({ ...data, mode: "job_ready" }).success).toBe(
    false,
  );
  expect(challengeInput.safeParse({ ...data, days: 30 }).success).toBe(false);
});

it("checks each tracker independently and calculates accuracy from the number attempted", () => {
  const rows = [
    { kind: "speaking", minutes: 30, score: 4 },
    { kind: "project", status: "complete" },
    { kind: "core", score: 5, status: "practicing" },
    { kind: "aptitude", attempts: 8, correct: 6 },
    { kind: "assessment", attempts: 4, correct: 3, minutes: 20 },
    { kind: "interview", minutes: 45, score: 2 },
    { kind: "application", status: "applied", review: "2028-02-29" },
    {
      kind: "dsa",
      topic: "Trees",
      platform: "Local",
      difficulty: "hard",
      status: "solved",
      review: null,
    },
  ];
  const labels = rows.map((row) =>
    describePractice(practiceDetails.parse(row)),
  );
  expect(labels[3]).toContain("75% accuracy");
  expect(labels[4]).toContain("20 min");
  expect(labels[7]).toContain("Trees");
  expect(
    practiceDetails.safeParse({ kind: "aptitude", attempts: 3, correct: 4 })
      .success,
  ).toBe(false);
  expect(
    practiceDetails.safeParse({
      kind: "assessment",
      attempts: 0,
      correct: 0,
      minutes: 10,
    }).success,
  ).toBe(false);
  expect(
    practiceDetails.safeParse({ kind: "speaking", minutes: 10, score: 6 })
      .success,
  ).toBe(false);
});
