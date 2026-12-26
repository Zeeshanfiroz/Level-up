"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { consult } from "@/server/coach-provider";
import { approveOutline } from "@/server/coach";
import { readAnalytics } from "@/server/analytics";
import { summarize } from "@/features/analytics/model";
import {
  brief,
  questions,
  outline,
  localQuestion,
  localOutline,
  editRequest,
  applyEdits,
  edits,
  localEdit,
  recommendation,
} from "./model";

export async function askGoal(input: unknown) {
  const user = await requireUser();
  const { goal, useAI } = z
    .strictObject({ goal: brief.shape.goal, useAI: z.boolean() })
    .parse(input);
  return consult(getDatabase(), user.id, useAI, {
    instruction:
      "Ask one specific follow-up question about their experience, constraints or desired outcome. Dates and session length are collected separately.",
    schema: questions,
    data: { goal },
    fallback: () => localQuestion(goal),
  });
}

export async function proposeGoal(input: unknown) {
  const user = await requireUser();
  const { data, useAI, question } = z
    .strictObject({
      data: brief,
      useAI: z.boolean(),
      question: questions.shape.question,
    })
    .parse(input);
  const result = await consult(getDatabase(), user.id, useAI, {
    instruction:
      "Propose 3 to 6 concrete sequential actions tailored to this person's goal, deadline and answer. Each must fit a single session within their minutes limit.",
    schema: outline,
    data: { ...data, question },
    fallback: () => localOutline(data),
  });
  return {
    ...result,
    value: {
      tasks: result.value.tasks.map((t) => ({
        ...t,
        minutes: Math.min(data.minutes, t.minutes),
      })),
    },
  };
}

export async function confirmGoal(input: unknown) {
  const user = await requireUser();
  const issue = await approveOutline(getDatabase(), user.id, input);
  if (!issue) revalidatePath("/workspace", "layout");
  return issue;
}

export async function editSchedule(input: unknown) {
  const user = await requireUser();
  const { items, message, useAI } = editRequest.parse(input);
  const result = await consult(getDatabase(), user.id, useAI, {
    instruction:
      "Interpret the scheduling request as edits to existing numbered steps. Preserve durations unless asked. Return only changed steps with absolute YYYY-MM-DD and HH:MM fields. Return empty changes for unclear instructions.",
    schema: edits,
    data: {
      message,
      items: items.map(({ title, day, from, to, omitted }, i) => ({
        step: i + 1,
        title,
        day,
        from,
        to,
        omitted,
      })),
    },
    fallback: () => localEdit(message, items),
  });
  return { items: applyEdits(items, result.value), source: result.source };
}

export async function reviewWeek(input: unknown) {
  const user = await requireUser();
  const useAI = z.boolean().parse(input);
  const { timeZone, dailyMinutes } = await workspaceSettings();
  const db = getDatabase();
  const { rows } = await readAnalytics(db, user.id, timeZone, new Date(), 7);
  const { done, total, actual, planned, completed } = summarize(rows);
  const focused = Math.round(actual / 60000),
    booked = Math.round(planned / 60000);
  const lighten =
    (booked > 0 && focused < booked * 0.65) || (total > 0 && done < total / 2);
  const result = await consult(db, user.id, useAI, {
    instruction:
      "Review these seven-day totals. Give one specific, supportive adjustment for the next seven days. Suggest a break between blocks of 5 to 20 minutes. Do not assume unrecorded time was wasted.",
    data: {
      focusedMinutes: focused,
      plannedMinutes: booked,
      completedTasks: completed,
      due: total,
      dueCompleted: done,
      dailyMinutes,
    },
    schema: recommendation,
    fallback: () =>
      lighten
        ? {
            advice:
              "Try a lighter week. Protect a 15-minute break after each block, and start with one short priority each day.",
            breakMinutes: 15,
          }
        : {
            advice:
              booked || completed
                ? "Keep your current pace. Schedule the most important task first and protect short breaks."
                : "Start with one short focus block. Track a few days so we can compare your plan with actual time.",
            breakMinutes: 5,
          },
  });
  return {
    ...result,
    summary:
      focused +
      " min focused · " +
      booked +
      " min planned · " +
      completed +
      (completed === 1 ? " task completed" : " tasks completed"),
  };
}
