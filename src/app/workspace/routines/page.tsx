import Link from "next/link";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { RoutineCard, RoutineForm } from "@/features/routines/planner";
import { civilDate, localDay } from "@/features/routines/schedule";
import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readRoutines } from "@/server/routines";

export const metadata = { title: "Habits and recurring tasks · LevelUp" };

export default async function RoutinesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser(),
    db = getDatabase(),
    params = await searchParams;
  const settings = await workspaceSettings();
  const now = new Date();
  const day =
    civilDate.safeParse(params.day).data ?? localDay(now, settings.timeZone);
  const after = z.uuid().safeParse(params.after).data;
  const { items, hasMore } = await readRoutines(db, user.id, day, after, now);
  const last = items.at(-1);
  return (
    <main className="mx-auto min-h-dvh max-w-3xl space-y-5 px-6 py-8">
      <Link href="/workspace" className="text-primary underline">
        My workspace
      </Link>
      <h1 className="text-3xl font-semibold">Habits and recurring tasks</h1>
      <form
        action="/workspace/routines"
        className="flex flex-wrap items-end gap-3"
      >
        <label>
          View date
          <input
            className="block rounded border border-input bg-surface p-2"
            name="day"
            type="date"
            required
            defaultValue={day}
          />
        </label>
        <Button type="submit" variant="outline">
          View day
        </Button>
      </form>
      <details className="rounded-lg border border-line bg-surface p-4">
        <summary className="cursor-pointer font-semibold">New routine</summary>
        <div className="mt-4">
          <RoutineForm day={day} />
        </div>
      </details>
      {items.length ? (
        items.map((routine) => (
          <RoutineCard key={routine.id + day} day={day} routine={routine} />
        ))
      ) : (
        <p>
          No routines yet. Create a habit or recurring task to plan your first
          day.
        </p>
      )}
      {hasMore && last && (
        <Link
          className="text-primary underline"
          href={{
            pathname: "/workspace/routines",
            query: { day, after: last.id },
          }}
        >
          More routines
        </Link>
      )}
    </main>
  );
}
