import Link from "next/link";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { PlanForm } from "@/features/planning/form";
import { civilDate, localDay, shiftDate } from "@/features/routines/schedule";
import { getDatabase } from "@/server/db";
import { requireUser, workspaceSettings } from "@/server/session";
import { readCalendar } from "@/server/planning";

const field = "block w-full rounded border border-input bg-surface p-2";
function BlockFields({
  title,
  start,
  end,
  goalId,
  goals,
}: {
  title?: string;
  start: string;
  end: string;
  goalId: string | null;
  goals: { id: string; title: string }[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label>
        Block title
        <input
          className={field}
          name="title"
          maxLength={120}
          required
          defaultValue={title}
        />
      </label>
      <label>
        Linked goal
        <select className={field} name="goalId" defaultValue={goalId ?? ""}>
          <option value="">Independent block</option>
          {goalId && !goals.some((item) => item.id === goalId) && (
            <option value={goalId}>Current goal</option>
          )}
          {goals.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        Starts at
        <input
          className={field}
          type="datetime-local"
          name="start"
          required
          defaultValue={start}
        />
      </label>
      <label>
        Ends at
        <input
          className={field}
          type="datetime-local"
          name="end"
          required
          defaultValue={end}
        />
      </label>
    </div>
  );
}
export const metadata = { title: "Calendar · LevelUp" };

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string; view?: string; goal?: string }>;
}) {
  const user = await requireUser(),
    settings = await workspaceSettings(),
    db = getDatabase(),
    params = await searchParams;
  const day =
    civilDate.safeParse(params.day).data ??
    localDay(new Date(), settings.timeZone);
  const view =
    z.enum(["day", "week", "month"]).safeParse(params.view).data ?? "day";
  const monthStart = day.slice(0, 8) + "01",
    weekday = new Date(day + "T00:00:00Z").getUTCDay();
  const first =
    view === "month"
      ? monthStart
      : view === "week"
        ? shiftDate(day, -((weekday + 6) % 7))
        : day;
  const from = first < "1900-01-01" ? "1900-01-01" : first;
  const nextMonth = new Date(monthStart + "T00:00:00Z");
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1);
  const length =
    view === "month"
      ? Math.round(
          (nextMonth.getTime() - Date.parse(monthStart + "T00:00:00Z")) /
            86400000,
        )
      : view === "week"
        ? 7
        : 1;
  const previous =
      view === "month" ? shiftDate(monthStart, -1) : shiftDate(from, -length),
    next = shiftDate(from, length);
  const [calendar, goals] = await Promise.all([
    readCalendar(db, user.id, from, length, settings.timeZone),
    db.goal.findMany({
      where: { userId: user.id },
      select: { id: true, title: true },
      take: 100,
      orderBy: [{ deadline: "asc" }, { id: "asc" }],
    }),
  ]);
  const selectedId = z.uuid().safeParse(params.goal).data;
  const selected = selectedId
    ? await db.goal.findUnique({
        where: { id: selectedId, userId: user.id },
        select: { id: true, title: true },
      })
    : null;
  if (selected && !goals.some((goal) => goal.id === selected.id))
    goals.push(selected);
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: settings.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const wall = (date: Date) =>
    localDay(date, settings.timeZone) + "T" + clock.format(date);
  const minutes = calendar.blocks.reduce(
    (total, block) =>
      total +
      (Math.min(block.end.getTime(), calendar.bounds.end.getTime()) -
        Math.max(block.start.getTime(), calendar.bounds.start.getTime())) /
        60000,
    0,
  );
  const datedBlocks = calendar.blocks.map((block) => ({
    block,
    first: localDay(block.start, settings.timeZone),
    last: localDay(new Date(block.end.getTime() - 1), settings.timeZone),
  }));
  return (
    <main className="mx-auto max-w-4xl space-y-5 px-6 py-8">
      <h1 className="text-3xl font-semibold">Calendar</h1>
      <form
        action="/workspace/calendar"
        className="flex flex-wrap items-end gap-3"
      >
        {selected && <input type="hidden" name="goal" value={selected.id} />}
        <label>
          Planner date
          <input
            className={field}
            name="day"
            type="date"
            required
            defaultValue={day}
          />
        </label>
        <label>
          View
          <select name="view" className={field} defaultValue={view}>
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </label>
        <Button type="submit">Show plan</Button>
      </form>
      <nav aria-label="Calendar dates" className="flex gap-5">
        <Link
          className="text-primary underline"
          href={{
            pathname: "/workspace/calendar",
            query: { day: previous, view },
          }}
        >
          Previous {view}
        </Link>
        <Link
          className="text-primary underline"
          href={{ pathname: "/workspace/calendar", query: { day: next, view } }}
        >
          Next {view}
        </Link>
      </nav>
      <p>
        {from} – {shiftDate(from, length - 1)} · {settings.timeZone} ·{" "}
        {calendar.truncated
          ? "Showing a partial plan"
          : minutes + " min scheduled"}{" "}
        · {settings.dailyMinutes * length} min budget
      </p>
      <details>
        <summary className="cursor-pointer font-semibold">
          New time block
        </summary>
        <PlanForm action="block" button="Schedule block">
          <BlockFields
            start={day + "T09:00"}
            end={day + "T09:30"}
            goalId={selected?.id ?? null}
            goals={goals}
          />
        </PlanForm>
      </details>
      {calendar.truncated && (
        <p>
          Showing up to 250 records of each type. Select a shorter view for more
          detail.
        </p>
      )}
      {Array.from({ length }, (_, i) => shiftDate(from, i)).map((date) => {
        const blocks = datedBlocks
          .filter((item) => item.first <= date && item.last >= date)
          .map((item) => item.block);
        const tasks = calendar.tasks.filter(
            (task) => task.dueDate?.toISOString().slice(0, 10) === date,
          ),
          milestones = calendar.milestones.filter(
            (m) => m.due.toISOString().slice(0, 10) === date,
          );
        return (
          <section
            aria-label={date}
            key={date}
            className="space-y-2 border-t border-line py-3"
          >
            <h2 className="font-semibold">{date}</h2>
            {blocks.map((block) => (
              <article
                key={block.id}
                className="space-y-2 rounded-md border border-line bg-surface p-3"
              >
                <h3>
                  {clock.format(block.start)} – {clock.format(block.end)} ·{" "}
                  {block.title}
                </h3>
                <details>
                  <summary className="cursor-pointer text-primary">
                    Reschedule or edit
                  </summary>
                  <PlanForm action="block" id={block.id} button="Save block">
                    <input
                      type="hidden"
                      name="revision"
                      value={block.revision}
                    />
                    <BlockFields
                      title={block.title}
                      start={wall(block.start)}
                      end={wall(block.end)}
                      goals={goals}
                      goalId={block.goalId}
                    />
                  </PlanForm>
                </details>
                <PlanForm
                  action="deleteBlock"
                  id={block.id}
                  button="Delete block"
                  confirmText="Delete this time block?"
                />
              </article>
            ))}
            {tasks.map((task) => (
              <p key={task.id}>
                {task.completedAt ? "Completed task" : "Task due"} ·{" "}
                {task.title}
              </p>
            ))}
            {milestones.map((m) => (
              <p key={m.id}>
                {m.completed ? "Completed milestone" : "Milestone due"} ·{" "}
                {m.title}
              </p>
            ))}
            {!blocks.length && !tasks.length && !milestones.length && (
              <p className="text-sm text-muted">Nothing scheduled.</p>
            )}
          </section>
        );
      })}
    </main>
  );
}
