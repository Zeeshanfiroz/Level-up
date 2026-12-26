import { WeeklyCoach } from "@/features/coach/weekly";
import { coachConfig } from "@/server/coach-provider";
import Link from "next/link";
import { TopicCoverage } from "@/features/challenges/coverage";
import type { readAnalytics } from "@/server/analytics";
import { clockText } from "@/features/focus/model";
import { ActivityChart } from "./activity-chart";
import { ratio, summarize } from "./model";

const panel =
  "rounded-xl border border-line bg-surface p-5 space-y-3 min-w-0 [overflow-wrap:anywhere]";
const heading = "text-xl font-semibold";

export function Analytics({
  report,
  zone,
}: {
  report: Awaited<ReturnType<typeof readAnalytics>>;
  zone: string;
}) {
  const { rows, subjects, goals, rewards } = report;
  const summary = summarize(rows),
    week = summarize(rows.slice(-7));
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Progress</h1>
          <p className="text-sm text-muted">
            {report.first} – {report.today} · {zone}
          </p>
        </div>
        <nav
          aria-label="Reporting period"
          className="flex rounded-lg border border-line bg-surface p-1"
        >
          {[7, 30].map((days) => (
            <Link
              key={days}
              href={"/workspace/analytics?days=" + days}
              className="rounded-md px-4 py-2 text-sm font-medium aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
              aria-current={rows.length === days ? "page" : undefined}
            >
              Last {days} days
            </Link>
          ))}
        </nav>
      </header>
      <section className={panel}>
        <h2 className={heading}>Planned and recorded time</h2>
        <dl className="grid grid-cols-2 gap-3 py-2 text-sm sm:grid-cols-4">
          {[
            ["Focused", clockText(summary.actual)],
            ["Planned", clockText(summary.planned)],
            [
              "Completion",
              summary.total
                ? summary.completion +
                  " · " +
                  summary.done +
                  "/" +
                  summary.total
                : "No items due",
            ],
            [
              "Active days",
              summary.active +
                "/" +
                summary.tracked +
                " · " +
                summary.consistency,
            ],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted">{label}</dt>
              <dd className="text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <ActivityChart rows={rows} />
        <p className="text-sm">
          Completed sessions count on the day they ended. Times use hours,
          minutes and seconds. Calendar blocks split at local midnight.
        </p>
      </section>
      <WeeklyCoach available={Boolean(coachConfig())} />
      {report.notes.length > 0 && (
        <details className={panel}>
          <summary className={heading}>
            Daily notes · {report.notes.length}
          </summary>
          {report.notes.map((note) => (
            <article
              className="space-y-2 border-t border-line pt-3"
              key={note.day.toISOString()}
            >
              <h3 className="text-sm font-semibold">
                {note.day.toISOString().slice(0, 10)}
              </h3>
              <p className="whitespace-pre-wrap">{note.body}</p>
            </article>
          ))}
        </details>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <section className={panel}>
          <h2 className={heading}>Weekly review</h2>
          <p>
            In the last 7 days you completed {week.completed} tasks and met{" "}
            {week.met} routine targets. You recorded {clockText(week.actual)} of
            focus time.
          </p>
          <p>
            {week.total
              ? week.done + " of " + week.total + " due items are complete."
              : "No items were due this week."}
          </p>
          <Link
            href="/workspace/roadmap"
            className="font-medium text-primary underline"
          >
            Preview next week
          </Link>
        </section>
        <details className={panel}>
          <summary className={heading}>Streaks and records</summary>
          <p>
            Current streak · {rewards.current} active days
            <br />
            Longest streak · {rewards.longest} active days
            <br />
            Best day · {rewards.bestDayXp} XP
          </p>
          <p>
            {summary.bestFocus
              ? "Most focus in this period · " +
                clockText(summary.bestFocus.actual) +
                " on " +
                summary.bestFocus.day
              : "No completed focus time in this period."}
          </p>
          <p className="text-sm text-muted">
            Earning XP adds a streak day. A recovery day keeps the streak open.
          </p>
        </details>
      </div>
      <section className={panel}>
        <h2 className={heading}>Time by goal</h2>
        {goals.length ? (
          <ul className="divide-y divide-line">
            {goals.slice(0, 50).map((g) => (
              <li
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <Link
                    href={"/workspace/goals/" + g.id}
                    className="font-semibold text-primary underline"
                  >
                    {g.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {g.state} ·{" "}
                    {g.milestones
                      ? g.done + "/" + g.milestones + " milestones complete"
                      : "No milestones"}
                  </p>
                </div>
                <p className="tabular-nums">
                  {clockText(g.actual)} focused · {clockText(g.planned)} planned
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No active goals or goal-linked time in this period.</p>
        )}
        <p className="text-sm text-muted">
          {goals.length > 50 &&
            "Showing the first 50 goals by focus and booked time. "}
          Totals above include unassigned time. Milestones show current
          progress.
        </p>
      </section>
      <section className={panel}>
        <h2 className={heading}>Focus by subject</h2>
        {subjects.length ? (
          <ul className="space-y-2">
            {subjects.slice(0, 20).map((s) => (
              <li key={s.subject}>
                <div className="flex justify-between gap-4">
                  <span>{s.subject}</span>
                  <span className="tabular-nums">{clockText(s.actual)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded bg-line">
                  <div
                    className="h-full rounded bg-primary"
                    style={{
                      width: summary.actual
                        ? (100 * s.actual) / summary.actual + "%"
                        : "0%",
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p>No completed sessions yet.</p>
        )}
        {subjects.length > 20 && (
          <p>Showing the top 20 subjects by active time.</p>
        )}
      </section>
      <section className={panel}>
        {report.coverage.length > 0 && (
          <TopicCoverage values={report.coverage} />
        )}
        <h2 className={heading}>Daily activity</h2>
        <p className="text-sm text-muted">
          Completion counts tasks due that day and scheduled routine targets.
          Skips remain due. Cancellations and pauses are excluded. No due items
          gives no rate. An active day includes a task completion, a met
          routine, recorded focus or positive XP.
        </p>
        <ol className="divide-y divide-line">
          {rows
            .slice()
            .reverse()
            .map((d) => (
              <li
                key={d.day}
                className="flex flex-wrap justify-between gap-2 py-3 text-sm tabular-nums"
              >
                <time dateTime={d.day} className="font-semibold">
                  {d.day}
                </time>
                {d.tracked ? (
                  <>
                    <span>
                      {d.due + d.routines
                        ? ratio(d.done + d.met, d.due + d.routines) +
                          " complete"
                        : "No items due"}
                    </span>
                    <span>
                      {clockText(d.actual)} focused · {clockText(d.planned)}{" "}
                      planned
                    </span>
                    <span>
                      {d.completed} tasks · {d.met} targets
                    </span>
                    <span>{d.recovery ? "Recovery" : ""}</span>
                  </>
                ) : (
                  <span className="text-muted">No history</span>
                )}
              </li>
            ))}
        </ol>
      </section>
    </main>
  );
}
