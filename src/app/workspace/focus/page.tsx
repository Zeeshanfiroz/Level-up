import { FocusTimer } from "@/features/focus/timer";
import { clockText } from "@/features/focus/model";
import { getDatabase } from "@/server/db";
import { readFocus } from "@/server/focus";
import { requireUser, workspaceSettings } from "@/server/session";

export const metadata = { title: "Focus timer · LevelUp" };

export default async function FocusPage() {
  const user = await requireUser();
  const [settings, { active, history, tasks, subjects, goals }] =
    await Promise.all([workspaceSettings(), readFocus(getDatabase(), user.id)]);
  const last = history[0];
  const breakUntil =
    last?.endedAt && last.status === "completed"
      ? last.endedAt.getTime() + last.breakMinutes * 60_000
      : 0;
  const dateFormat = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: settings.timeZone,
  });
  return (
    <main className="mx-auto max-w-4xl space-y-7 px-5 py-8">
      <h1 className="text-3xl font-semibold">Focus timer</h1>
      <FocusTimer
        active={active}
        tasks={tasks}
        goals={goals}
        serverTime={new Date().getTime()}
        breakUntil={breakUntil}
      />
      {subjects.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold">Time by subject</h2>
          <p className="text-sm text-muted">
            Completed sessions · Top 20 subjects
          </p>
          <dl className="mt-3 divide-y divide-line">
            {subjects.map((row) => (
              <div
                key={row.subject}
                className="flex justify-between gap-3 py-2"
              >
                <dt className="min-w-0 wrap-anywhere">{row.subject}</dt>
                <dd className="tabular-nums">
                  {clockText(row._sum?.elapsedMs ?? 0)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section>
        <h2 className="text-xl font-semibold">Session history</h2>
        {!history.length ? (
          <p className="mt-2 text-muted">
            Your completed and cancelled sessions will appear here.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted">
              Latest 30 sessions · {settings.timeZone}
            </p>
            <ol className="mt-2 divide-y divide-line">
              {history.map((item) => (
                <li key={item.id} className="space-y-1 py-3 wrap-anywhere">
                  <div className="flex flex-wrap justify-between gap-2">
                    <strong>{item.subject}</strong>
                    <span className="tabular-nums">
                      {clockText(item.elapsedMs)} · {item.status}
                    </span>
                  </div>
                  <p className="text-sm text-muted">
                    {item.endedAt && dateFormat.format(item.endedAt)} ·{" "}
                    {item.mode}
                    {item.task && " · " + item.task.title}
                    {item.goal && " · " + item.goal.title}
                  </p>
                  {item.note && (
                    <p className="whitespace-pre-wrap">{item.note}</p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </main>
  );
}
