import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireUser, workspaceSettings } from "@/server/session";
import { localDay } from "@/features/routines/schedule";
import { goalTime } from "@/server/goal-measures";
import { GoalProgress } from "@/features/planning/goal-progress";
import { getDatabase } from "@/server/db";
import { readGoalDetail } from "@/server/goal-detail";
import { GoalFields } from "@/features/planning/goal-fields";
import { PlanForm } from "@/features/planning/form";
import { Button } from "@/components/ui/button";
import { countDays } from "@/features/planning/dates";

const field = "block w-full rounded border border-input bg-surface p-2";
export const metadata = { title: "Goal details · LevelUp" };

export default async function GoalPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; after?: string }>;
}) {
  const user = await requireUser(),
    id = z.uuid().safeParse((await params).id).data,
    p = await searchParams;
  if (!id) notFound();
  const q = z.string().trim().max(120).safeParse(p.q).data ?? "";
  const data = await readGoalDetail(
    getDatabase(),
    user.id,
    id,
    q,
    z.uuid().safeParse(p.after).data,
  );
  if (!data) notFound();
  const { timeZone } = await workspaceSettings();
  const today = localDay(new Date(), timeZone);
  const time = await goalTime(getDatabase(), user.id, id, today, timeZone);
  const { goal, milestones, links } = data,
    last = milestones.at(-1),
    path = "/workspace/goals/" + id;
  const length = goal.deadline
    ? countDays(
        goal.start.toISOString().slice(0, 10),
        goal.deadline.toISOString().slice(0, 10),
      )
    : null;
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <Link className="text-primary underline" href="/workspace/goals">
        Goals
      </Link>
      <h1 className="text-3xl font-semibold wrap-anywhere">{goal.title}</h1>
      {goal.challenge && (
        <Link
          className="inline-block text-primary underline"
          href={path + "/challenge"}
        >
          {goal.challenge.mode === "job_ready"
            ? "Challenge schedule and trackers"
            : "Plan schedule"}
        </Link>
      )}
      <p>
        {goal.start.toISOString().slice(0, 10)} –{" "}
        {goal.deadline?.toISOString().slice(0, 10) ?? "Open-ended"} ·{" "}
        {goal.state} · {goal.priority} priority
        {length && " · " + length + (length === 1 ? " day" : " days")}
        {goal.dailyMinutes && " · " + goal.dailyMinutes + " min/day"}
        {goal.weeklyMinutes && " · " + goal.weeklyMinutes + " min/week"}
      </p>
      {goal.description && (
        <p className="whitespace-pre-wrap wrap-anywhere">{goal.description}</p>
      )}
      <details>
        <summary className="cursor-pointer font-semibold">Edit goal</summary>
        <PlanForm action="goal" id={id} button="Save goal">
          <GoalFields
            goal={goal}
            today={goal.start.toISOString().slice(0, 10)}
          />
        </PlanForm>
      </details>
      <Link
        className="text-primary underline"
        href={{ pathname: "/workspace/calendar", query: { goal: id } }}
      >
        Plan time for this goal
      </Link>
      <GoalProgress data={data} time={time} today={today} />
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Milestones</h2>
        <PlanForm action="milestone" button="Add milestone">
          <input type="hidden" name="goalId" value={id} />
          <label className="block">
            Milestone title
            <input name="title" className={field} required maxLength={120} />
          </label>
          <label className="block">
            Milestone date
            <input
              name="due"
              className={field}
              type="date"
              required
              min={goal.start.toISOString().slice(0, 10)}
              max={goal.deadline?.toISOString().slice(0, 10)}
            />
          </label>
        </PlanForm>
        <ul className="divide-y divide-line">
          {milestones.map((m) => (
            <li key={m.id} className="py-3">
              <p>
                {m.title} · {m.due.toISOString().slice(0, 10)} ·{" "}
                {m.completed ? "Completed" : "Open"}
              </p>
              <PlanForm
                action="check"
                id={m.id}
                button={m.completed ? "Reopen milestone" : "Complete milestone"}
              >
                <input
                  name="completed"
                  type="hidden"
                  value={String(!m.completed)}
                />
              </PlanForm>
              <details>
                <summary className="cursor-pointer text-primary">
                  Edit milestone
                </summary>
                <PlanForm action="milestone" id={m.id} button="Save milestone">
                  <input type="hidden" name="goalId" value={id} />
                  <label>
                    Revised title
                    <input
                      className={field}
                      name="title"
                      maxLength={120}
                      defaultValue={m.title}
                      required
                    />
                  </label>
                  <label>
                    Revised due date
                    <input
                      className={field}
                      name="due"
                      type="date"
                      required
                      defaultValue={m.due.toISOString().slice(0, 10)}
                    />
                  </label>
                </PlanForm>
              </details>
            </li>
          ))}
        </ul>
        {last && data.moreMilestones && (
          <Link href={{ pathname: path, query: { after: last.id, q } }}>
            More milestones
          </Link>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Linked tasks and routines</h2>
        <details>
          <summary className="cursor-pointer font-medium text-primary">
            New task for this goal
          </summary>
          <PlanForm action="planTask" button="Save task to goal">
            <input type="hidden" name="goalId" value={id} />
            <label className="block">
              Task title
              <input className={field} name="title" maxLength={120} required />
            </label>
            <label className="block">
              Task due date
              <input
                className={field}
                type="date"
                name="due"
                required
                min={goal.start.toISOString().slice(0, 10)}
                max={goal.deadline?.toISOString().slice(0, 10)}
              />
            </label>
          </PlanForm>
        </details>
        <form action={path}>
          <label>
            Find by title
            <input
              type="search"
              className={field}
              name="q"
              maxLength={120}
              defaultValue={q}
            />
          </label>
          <Button size="sm" type="submit">
            Find items
          </Button>
        </form>
        {links.map((item) => (
          <div key={item.kind + item.id} className="py-2">
            <p>
              {item.kind === "task" ? (
                <>
                  <Link
                    className="text-primary underline"
                    href={{
                      pathname: "/workspace/tasks",
                      query: { q: item.title },
                    }}
                  >
                    {item.title}
                  </Link>{" "}
                  · {item.completedAt ? "completed" : "task"}
                  {item.dueDate &&
                    " · " + item.dueDate.toISOString().slice(0, 10)}
                </>
              ) : (
                item.title + " · routine"
              )}
            </p>
            <PlanForm
              action={item.goalId === id ? "unlink" : "link"}
              id={item.id}
              button={
                item.goalId === id
                  ? "Unlink"
                  : item.goalId
                    ? "Move to this goal"
                    : "Link to goal"
              }
            >
              <input type="hidden" name="goalId" value={id} />
              <input type="hidden" name="kind" value={item.kind} />
            </PlanForm>
          </div>
        ))}
        {!links.length && (
          <p>
            {q
              ? "No matching items."
              : "Search by title to link an existing task or routine."}
          </p>
        )}
        {data.moreLinks && (
          <p>
            Showing up to 25 tasks and 25 routines. Refine the title search for
            more results.
          </p>
        )}
      </section>
    </main>
  );
}
