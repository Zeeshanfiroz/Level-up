import { notFound } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readChallenge, topicCoverage } from "@/server/challenges";
import { localDay } from "@/features/routines/schedule";
import { SavedSchedule } from "@/features/challenges/schedule";
import { PracticeForm } from "@/features/challenges/practice";
import { describePractice, trackerNames } from "@/features/challenges/trackers";
import { TopicCoverage } from "@/features/challenges/coverage";

export const metadata = { title: "Challenge details · LevelUp" };

export default async function ChallengePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ after?: string }>;
}) {
  const user = await requireUser();
  const id = z.uuid().safeParse((await params).id).data;
  if (!id) notFound();
  const after = z.uuid().safeParse((await searchParams).after).data;
  const db = getDatabase(),
    settings = await workspaceSettings();
  const challenge = await readChallenge(db, user.id, id, after);
  if (!challenge) notFound();
  const { goal, entries, schedules, mode } = challenge;
  const today = localDay(new Date(), settings.timeZone);
  const start = goal.start.toISOString().slice(0, 10);
  const coverage =
    mode === "job_ready"
      ? await topicCoverage(db, user.id, start, today, id)
      : [];
  const path = "/workspace/goals/" + id;
  const last = entries.at(-1);
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-5 py-8">
      <Link className="text-primary underline" href={path}>
        Milestones and progress
      </Link>
      <h1 className="text-3xl font-semibold wrap-anywhere">{goal.title}</h1>
      <p>
        {start} – {goal.deadline?.toISOString().slice(0, 10) ?? "Open-ended"} ·{" "}
        {settings.timeZone}
      </p>
      <SavedSchedule
        goalId={id}
        versions={schedules}
        day={today < start ? start : today}
        budget={settings.dailyMinutes}
      />
      <Link href="/workspace/calendar" className="text-primary underline">
        Review calendar
      </Link>
      {mode === "job_ready" && (
        <>
          {today >= start ? (
            <PracticeForm goalId={id} today={today} start={start} />
          ) : (
            <p>Practice trackers open on {start}.</p>
          )}
          {coverage.length > 0 && <TopicCoverage values={coverage} />}
          <section className="space-y-3">
            <h2 className="text-xl font-semibold">Practice history</h2>
            {entries.length ? (
              <ol className="divide-y divide-line">
                {entries.map((e) => (
                  <li className="wrap-anywhere py-3" key={e.id}>
                    <p className="text-sm text-muted">
                      {e.day.toISOString().slice(0, 10)} ·{" "}
                      {trackerNames[e.details.kind]}
                    </p>
                    <h3 className="font-semibold">{e.title}</h3>
                    <p>{describePractice(e.details)}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <p>No entries yet.</p>
            )}
            {after && (
              <Link
                href={path + "/challenge"}
                className="mr-4 text-primary underline"
              >
                Newest entries
              </Link>
            )}
            {last && challenge.hasMore && (
              <Link
                className="text-primary underline"
                href={path + "/challenge?after=" + last.id}
              >
                Older entries
              </Link>
            )}
          </section>
        </>
      )}
    </main>
  );
}
