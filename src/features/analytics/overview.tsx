import { NotePad } from "@/features/daily/note";
import { Reminders } from "@/features/daily/reminders";
import Link from "next/link";
import { localDay } from "@/features/routines/schedule";
import type { AccountSettings } from "@/features/account/settings";
import { getDatabase } from "@/server/db";
import { readOverview } from "@/server/analytics";
import { Landscape, Icon } from "@/components/ui/identity";
import { Button } from "@/components/ui/button";
import { QuickAdd } from "./quick-add";
import { summarize } from "./model";
import { DailyTasks } from "./daily-tasks";

const link = "text-sm font-semibold text-primary hover:underline";
export async function Overview({
  marker,
  userId,
  settings,
}: {
  marker: string;
  userId: string;
  settings: AccountSettings;
}) {
  const now = new Date(),
    zone = settings.timeZone;
  const {
    note,
    today,
    day,
    tasks,
    goals,
    missions,
    blocks,
    activeFocus,
    deadlines,
  } = await readOverview(getDatabase(), userId, zone, now);
  const progress = summarize([day]);
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const time = (date: Date) =>
    (localDay(date, zone) === today ? "" : localDay(date, zone) + " ") +
    clock.format(date);
  const label = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: zone,
  }).format(now);
  const booked = Math.round(day.planned / 60000);
  const current = blocks.find((b) => b.start <= now && now < b.end);
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{label}</p>
          <h1>Today</h1>
        </div>
        <Button asChild className="max-w-full">
          <Link href="/workspace/focus">
            <Icon name="timer" />
            {activeFocus ? "Open timer" : "Focus timer"}
          </Link>
        </Button>
      </header>
      <div className="grid items-stretch gap-5 lg:grid-cols-[1.5fr_1fr]">
        <section className="relative isolate overflow-hidden rounded-3xl bg-[#e3f4e8] p-6 text-[#123e34] sm:p-8">
          <Landscape />
          <div className="absolute inset-0 bg-linear-to-r from-[#e3f4e8] via-[#e3f4e8]/75 to-transparent sm:via-[#e3f4e8]/30" />
          <div className="relative max-w-[78%] space-y-3 sm:max-w-[62%]">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Icon name="coach" />
              AI Coach
            </p>
            <h2 className="text-2xl leading-tight font-semibold wrap-anywhere sm:text-[1.8rem]">
              {activeFocus
                ? "In focus · " + activeFocus.subject
                : current
                  ? current.title
                  : goals.length
                    ? "Make space for your goals."
                    : "What’s your next goal?"}
            </h2>
            <Link
              className="inline-flex items-center gap-2 rounded-xl bg-[#145747] px-4 py-3 text-sm font-semibold text-white hover:bg-[#103f34]"
              href={
                activeFocus || current ? "/workspace/focus" : "/workspace/coach"
              }
            >
              {activeFocus || current
                ? "Open focus"
                : goals.length
                  ? "Review with Coach"
                  : "Build my plan"}
              <Icon name="arrow" size={17} />
            </Link>
          </div>
        </section>
        <section className="panel flex flex-col justify-between gap-2 sm:gap-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Today’s progress</h2>
            <Link href="/workspace/analytics" className={link}>
              View report
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <div
              className="grid size-16 sm:size-25 shrink-0 place-items-center rounded-full bg-accent"
              style={{
                background:
                  "conic-gradient(var(--primary) " +
                  (progress.total ? progress.completion : "0%") +
                  ",var(--accent) 0)",
              }}
            >
              <span className="grid size-13 sm:size-20 place-items-center rounded-full bg-surface text-xl font-bold">
                {progress.total ? progress.completion : "0%"}
              </span>
            </div>
            <div className="space-y-1">
              <div className="font-semibold tabular-nums">
                {progress.total
                  ? progress.done +
                    " / " +
                    progress.total +
                    " · " +
                    progress.completion
                  : "No items due"}
              </div>
              <p className="text-sm text-muted">
                {Math.round(day.actual / 60000)} min focused
              </p>
              <p className="text-sm text-muted">
                {day.completed} tasks completed
              </p>
            </div>
          </div>
        </section>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className="panel space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Priorities</h2>
              <Link href="/workspace/tasks" className={link}>
                All tasks →
              </Link>
            </div>
            <QuickAdd today={today} />
            <DailyTasks
              key={marker}
              marker={marker}
              tasks={tasks.map((t) => ({
                id: t.id,
                updatedAt: t.updatedAt.toISOString(),
                title: t.title,
                due: t.dueDate?.toISOString().slice(0, 10) ?? null,
              }))}
              today={today}
            />
            {missions.length > 0 && (
              <div className="border-t border-line pt-3">
                <h3 className="font-semibold">Routines</h3>
                {missions.map((m) => (
                  <Link
                    key={m.id}
                    className={link + " block py-1"}
                    href="/workspace/routines"
                  >
                    {m.title}
                  </Link>
                ))}
              </div>
            )}
          </section>
          <NotePad
            key={marker + today}
            marker={marker}
            today={today}
            saved={note ?? { body: "", revision: 0 }}
          />
          {(goals.length > 0 || deadlines.length > 0) && (
            <section className="panel space-y-3">
              <h2 className="text-xl font-semibold">Active goals</h2>
              {goals.map((g) => (
                <Link
                  key={g.id}
                  className={link + " flex justify-between gap-2"}
                  href={"/workspace/goals/" + g.id}
                >
                  {g.title}
                  <span className="text-muted">
                    {g.deadline?.toISOString().slice(0, 10)}
                  </span>
                </Link>
              ))}
              {deadlines.length > 0 && (
                <h3 className="text-sm font-semibold">Upcoming milestones</h3>
              )}
              {deadlines.map((m) => (
                <p key={m.id} className="text-sm">
                  {m.due.toISOString().slice(0, 10)} · {m.title}
                </p>
              ))}
            </section>
          )}
        </div>
        <section className="panel space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Timeline</h2>
            <Link href="/workspace/calendar" className={link}>
              Open calendar
            </Link>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-accent">
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width:
                    Math.min(100, (100 * booked) / settings.dailyMinutes) + "%",
                }}
              />
            </div>
            <p className="text-sm text-muted">
              {booked} of {settings.dailyMinutes} minutes booked · {zone}
            </p>
          </div>
          <Reminders
            bookings={blocks
              .slice(0, 10)
              .filter((b) => b.start > now)
              .map((b) => ({
                id: b.id,
                title: b.title,
                start: b.start.getTime(),
              }))}
          />
          {blocks.length ? (
            <ol className="space-y-3">
              {blocks.slice(0, 10).map((b) => (
                <li
                  key={b.id}
                  className={
                    "rounded-xl border-l-4 border-primary p-3 " +
                    (b.id === current?.id ? "bg-accent" : "bg-background")
                  }
                >
                  <div className="text-sm text-muted">
                    {time(b.start)} – {time(b.end)}
                    {b.id === current?.id ? " · Now" : ""}
                  </div>
                  <span className="font-semibold">{b.title}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="py-3 text-sm text-muted">
              Your timeline is open. Book a block or preview your week.
            </p>
          )}
          <Link className={link} href="/workspace/roadmap">
            Plan my week →
          </Link>
        </section>
      </div>
    </>
  );
}
