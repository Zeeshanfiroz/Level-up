import { coachConfig } from "@/server/coach-provider";
import Link from "next/link";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { localDay, shiftDate } from "@/features/routines/schedule";
import {
  AvailabilityForm,
  Dependencies,
  Preview,
} from "@/features/roadmap/controls";
import { steps, windows, validateDraft } from "@/features/roadmap/model";
import { roadmapContext } from "@/server/roadmap-context";

export const metadata = { title: "Roadmap · LevelUp" };

export default async function RoadmapPage({
  searchParams,
}: {
  searchParams: Promise<{ gap?: string }>;
}) {
  const requested = Number((await searchParams).gap);
  const gap =
    Number.isInteger(requested) && requested >= 0 && requested <= 60
      ? requested
      : 5;
  const user = await requireUser(),
    db = getDatabase(),
    now = new Date();
  const userId = user.id;
  const [settings, preferences, tasks, links, history] = await Promise.all([
    workspaceSettings(),
    db.userSettings.findUnique({
      where: { userId },
      select: { availability: true, availabilityRevision: true },
    }),
    db.task.findMany({
      where: { userId, completedAt: null },
      orderBy: [{ dueDate: "asc" }, { id: "asc" }],
      select: { id: true, title: true },
      take: 100,
    }),
    db.taskDependency.findMany({
      where: { userId },
      orderBy: [{ taskId: "asc" }, { prerequisiteId: "asc" }],
      take: 100,
      select: {
        task: { select: { id: true, title: true } },
        prerequisite: { select: { id: true, title: true } },
      },
    }),
    db.planVersion.findMany({
      where: { userId },
      orderBy: { version: "desc" },
      take: 12,
    }),
  ]);
  const availability = windows.parse(preferences?.availability ?? []);
  const latest = history[0],
    draft = latest?.status === "draft" ? latest : null;
  const first =
    draft?.start.toISOString().slice(0, 10) ?? localDay(now, settings.timeZone);
  const items = draft ? steps.parse(draft.items) : [];
  const current = draft
    ? await roadmapContext(
        db,
        userId,
        first,
        now,
        items.some((i) => i.original),
      )
    : null;
  if (current) current.context.breakMinutes = draft?.breakMinutes ?? 0;
  const unavailable =
    current?.context.work.filter(
      (w) => !items.some((item) => item.key === w.key),
    ) ?? [];
  const warning =
    current &&
    (current.hash !== draft?.contextHash
      ? "Your inputs changed. Regenerate to review an updated plan."
      : validateDraft(current.context, items));
  const goals = await db.goal.findMany({
    where: { userId, id: { in: items.map((i) => i.goalId) } },
    select: { id: true, title: true },
    take: 100,
  });
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Roadmap</h1>
        <p>
          Plan seven days across active goals. Only approval adds blocks to your
          calendar.
        </p>
        <p className="text-sm text-muted">
          {settings.timeZone} · {settings.dailyMinutes} min per day ·{" "}
          <Link href="/workspace" className="text-primary underline">
            Change budget
          </Link>
        </p>
      </header>
      <details
        className="rounded-lg border border-line p-4"
        open={!availability.length}
      >
        <summary className="cursor-pointer font-semibold">
          Weekly availability · {availability.length}{" "}
          {availability.length === 1 ? "window" : "windows"}
        </summary>
        <p className="pt-2 text-sm text-muted">
          Choose hours when you can work. Leave rest days empty.
        </p>
        <AvailabilityForm
          key={preferences?.availabilityRevision ?? 0}
          revision={preferences?.availabilityRevision ?? 0}
          rows={availability}
        />
      </details>
      <details className="rounded-lg border border-line p-4">
        <summary className="cursor-pointer font-semibold">
          Task prerequisites · {links.length}
        </summary>
        <Dependencies tasks={tasks} links={links} />
      </details>
      {latest?.status === "approved" && (
        <p role="status">
          Schedule approved ·{" "}
          <Link
            className="text-primary underline"
            href={{
              pathname: "/workspace/calendar",
              query: {
                day:
                  steps.parse(latest.items).find((i) => !i.omitted)?.day ??
                  latest.start.toISOString().slice(0, 10),
                view: "week",
              },
            }}
          >
            View calendar
          </Link>
        </p>
      )}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Schedule preview</h2>
        <p className="text-sm text-muted">
          Link tasks to{" "}
          <Link className="text-primary underline" href="/workspace/goals">
            goals
          </Link>{" "}
          for specific steps. Estimates use task duration first, then recent
          focus sessions for that goal.
        </p>
        {warning && <p role="alert">{warning}</p>}
        {draft && !items.length && (
          <p>
            No steps fit this week. Check active goals, availability and
            existing bookings.
          </p>
        )}
        <Preview
          key={latest?.version ?? 0}
          version={latest?.version ?? 0}
          first={first}
          last={shiftDate(first, 6)}
          capacity={settings.dailyMinutes}
          draft={Boolean(draft)}
          initial={items}
          gap={draft?.breakMinutes ?? gap}
          aiAvailable={Boolean(coachConfig())}
          goalNames={Object.fromEntries(
            goals.map((goal) => [goal.id, goal.title]),
          )}
        />
        {unavailable.length > 0 && (
          <details>
            <summary className="cursor-pointer">
              Unscheduled work · {unavailable.length}
            </summary>
            <ul>
              {unavailable.map((work) => (
                <li key={work.key} className="py-1 wrap-anywhere">
                  {work.title} · {work.minutes} min ·{" "}
                  {work.after.some(
                    (id) =>
                      !items.some((i) => i.taskId === id && !i.omitted) &&
                      !current?.context.busy.some((b) => b.taskId === id),
                  )
                    ? "Waiting for a prerequisite"
                    : "No slot before " +
                      work.latest +
                      " within your hours, breaks and budget"}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Plan history</h2>
        {!history.length && (
          <p>Saved previews and approvals will appear here.</p>
        )}
        {history.map((version) => (
          <details key={version.version}>
            <summary className="cursor-pointer">
              Version {version.version} · {version.status} ·{" "}
              {version.createdAt.toISOString().slice(0, 16).replace("T", " ")}{" "}
              UTC
            </summary>
            <ol>
              {steps.parse(version.items).map((item) => (
                <li key={item.key} className="py-1 wrap-anywhere">
                  {item.day} · {item.from}–{item.to} · {item.title}
                  {item.omitted ? " · Omitted" : ""}
                </li>
              ))}
            </ol>
          </details>
        ))}
      </section>
    </main>
  );
}
