import Link from "next/link";
import { clockText } from "@/features/focus/model";
import { localDay } from "@/features/routines/schedule";
import type { AccountSettings } from "@/features/account/settings";
import { getDatabase } from "@/server/db";
import { readOverview } from "@/server/analytics";
import { readRewards } from "@/server/rewards";
import { ActivityChart } from "./activity-chart";
import { summarize } from "./model";
import { QuickAdd } from "./quick-add";

const panel =
  "min-w-0 space-y-3 rounded-xl border border-line bg-surface p-5 [overflow-wrap:anywhere]";
const link = "font-medium text-primary hover:underline";
const date = (d: Date) => d.toISOString().slice(0, 10);

export async function Overview({
  userId,
  settings,
}: {
  userId: string;
  settings: AccountSettings;
}) {
  const db = getDatabase(),
    now = new Date(),
    zone = settings.timeZone;
  const [overview, rewards] = await Promise.all([
    readOverview(db, userId, zone, now),
    readRewards(db, userId, localDay(now, zone)),
  ]);
  const { today, rows, day, tasks, missions, goals, blocks, deadlines } =
    overview;
  const progress = summarize([day]),
    week = summarize(rows);
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const time = (d: Date) =>
    localDay(d, zone) === today
      ? clock.format(d)
      : localDay(d, zone) + " " + clock.format(d);
  const current = blocks.find((b) => b.start <= now && now < b.end);
  const next = current
    ? { href: "/workspace/focus", text: "Start focus for " + current.title }
    : tasks[0]
      ? {
          href: "/workspace/tasks?q=" + encodeURIComponent(tasks[0].title),
          text: tasks[0].title,
        }
      : missions[0]
        ? { href: "/workspace/routines", text: missions[0].title }
        : goals.length
          ? { href: "/workspace/roadmap", text: "Review your next week" }
          : { href: "/workspace/goals", text: "Set your first goal" };
  return (
    <>
      <section className="space-y-4 rounded-xl bg-accent p-5 text-accent-foreground [overflow-wrap:anywhere]">
        <p className="text-sm font-medium">
          {today} · {zone}
        </p>
        <h2 className="text-lg">
          Up next{" "}
          <Link
            className="block text-2xl font-semibold underline decoration-1 underline-offset-4"
            href={next.href}
          >
            {next.text}
          </Link>
        </h2>
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt>Today’s progress</dt>
            <dd className="text-lg font-semibold">
              {progress.total
                ? progress.done +
                  " / " +
                  progress.total +
                  " · " +
                  progress.completion
                : "No items due"}
            </dd>
          </div>
          <div>
            <dt>Focused today</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {clockText(day.actual)}
            </dd>
          </div>
          <div>
            <dt>
              Level {rewards.level} · {rewards.name}
            </dt>
            <dd className="text-lg font-semibold">{rewards.xp} XP</dd>
          </div>
          <div>
            <dt>Streak · best {rewards.longest}</dt>
            <dd className="text-lg font-semibold">
              {rewards.current} active days
            </dd>
          </div>
        </dl>
      </section>
      <QuickAdd today={today} />
      <div className="grid gap-4 md:grid-cols-2">
        <section className={panel}>
          <h2 className="text-lg font-semibold">Today’s priorities</h2>
          {tasks.length ? (
            <ol className="divide-y divide-line">
              {tasks.map((t) => (
                <li key={t.id} className="py-2">
                  <Link
                    className={link}
                    href={"/workspace/tasks?q=" + encodeURIComponent(t.title)}
                  >
                    {t.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {t.priority} priority
                    {t.dueDate && " · Due " + date(t.dueDate)}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-muted">No ready tasks due today.</p>
          )}
          <h3 className="font-semibold">Routine missions</h3>
          {missions.length ? (
            <ul>
              {missions.map((m) => (
                <li key={m.id}>
                  <Link href="/workspace/routines" className={link}>
                    {m.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No pending routines today.</p>
          )}
        </section>
        <section className={panel}>
          <h2 className="text-lg font-semibold">Today’s schedule</h2>
          <p className="text-sm text-muted">
            {Math.round(day.planned / 60000)} of {settings.dailyMinutes} minutes
            booked
          </p>
          {blocks.length ? (
            <ol className="space-y-3">
              {blocks.slice(0, 10).map((b) => (
                <li key={b.id} className="border-l-2 border-primary pl-3">
                  <div className="text-sm text-muted">
                    {time(b.start)} – {time(b.end)}
                  </div>
                  {b.title}
                </li>
              ))}
            </ol>
          ) : (
            <p>No bookings yet.</p>
          )}
          <Link className={link} href="/workspace/calendar">
            {blocks.length > 10 ? "See all bookings" : "Manage schedule"}
          </Link>
        </section>
        <section className={panel}>
          <h2 className="text-lg font-semibold">Active goals</h2>
          {goals.length ? (
            <ul className="space-y-2">
              {goals.map((g) => (
                <li key={g.id}>
                  <Link className={link} href={"/workspace/goals/" + g.id}>
                    {g.title}
                  </Link>
                  {g.deadline && " · " + date(g.deadline)}
                </li>
              ))}
            </ul>
          ) : (
            <p>No active goals yet.</p>
          )}
          <h3 className="font-semibold">Upcoming milestones</h3>
          {deadlines.length ? (
            <ul>
              {deadlines.map((m) => (
                <li key={m.id}>
                  {date(m.due)} ·{" "}
                  <Link className={link} href={"/workspace/goals/" + m.goalId}>
                    {m.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">No upcoming milestones.</p>
          )}
          <h3 className="font-semibold">Recent achievements</h3>
          {rewards.achievements.length ? (
            <ul>
              {rewards.achievements.slice(0, 3).map((a) => (
                <li key={a.key}>
                  {a.key === "first_focus"
                    ? "First focus session"
                    : "First completion"}{" "}
                  · {localDay(a.earnedAt, zone)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">
              Your first achievement will appear here.
            </p>
          )}
        </section>
        <section className={panel}>
          <h2 className="text-lg font-semibold">Last 7 days</h2>
          <p>
            {clockText(week.actual)} focused · {week.xp} XP
          </p>
          <ActivityChart rows={rows} />
          <Link href="/workspace/analytics" className={link}>
            Review activity
          </Link>
        </section>
      </div>
    </>
  );
}
