import Link from "next/link";
import { z } from "zod";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readGoals } from "@/server/planning";
import { localDay } from "@/features/routines/schedule";
import { GoalFields } from "@/features/planning/goal-fields";
import { PlanForm } from "@/features/planning/form";

export const metadata = { title: "Goals · LevelUp" };

export default async function GoalsPage({
  searchParams,
}: {
  searchParams: Promise<{ after?: string }>;
}) {
  const user = await requireUser(),
    settings = await workspaceSettings();
  const after = z.uuid().safeParse((await searchParams).after).data;
  const { items, hasMore } = await readGoals(getDatabase(), user.id, after);
  const last = items.at(-1);
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <h1 className="text-3xl font-semibold">Goals</h1>
      <p>
        Plan for board exams, build a skill, improve your fitness or finish a
        project. Choose your own timeline, or use New goal for an open-ended
        goal.
      </p>
      <Link
        href="/workspace/goals/challenges?mode=personal"
        className="mr-4 inline-block rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
      >
        Create a personal plan
      </Link>
      <Link
        href="/workspace/goals/challenges"
        className="inline-block text-primary underline"
      >
        Explore optional challenges
      </Link>
      <details className="space-y-3 rounded-lg border border-line bg-surface p-4">
        <summary className="cursor-pointer font-semibold">New goal</summary>
        <PlanForm action="goal" button="Create goal">
          <GoalFields today={localDay(new Date(), settings.timeZone)} />
        </PlanForm>
      </details>
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((goal) => (
            <li key={goal.id} className="space-y-2 py-3">
              <Link
                href={"/workspace/goals/" + goal.id}
                className="font-semibold text-primary underline"
              >
                {goal.title}
              </Link>
              <p className="text-sm text-muted">
                {goal.state} · {goal.priority} priority ·{" "}
                {goal.deadline
                  ? "Due " + goal.deadline.toISOString().slice(0, 10)
                  : "Open-ended"}{" "}
                ·{" "}
                {goal.progress === null
                  ? "No milestones yet"
                  : goal.progress + "% of milestones completed"}{" "}
                · {goal._count.tasks} tasks · {goal._count.routines} routines
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p>No goals yet.</p>
      )}
      {last && hasMore && (
        <Link
          href={{ pathname: "/workspace/goals", query: { after: last.id } }}
        >
          More goals
        </Link>
      )}
    </main>
  );
}
