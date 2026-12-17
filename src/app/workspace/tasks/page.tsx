import Link from "next/link";
import { Button } from "@/components/ui/button";
import { TaskList } from "@/features/tasks/task-list";
import { taskSearch } from "@/features/tasks/model";
import { getDatabase } from "@/server/db";
import { requireUser, workspaceSettings } from "@/server/session";
import { localDay } from "@/features/routines/schedule";
import { listTasks } from "@/server/tasks";

export const metadata = { title: "My tasks · LevelUp" };

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const parsed = taskSearch.safeParse(await searchParams);
  const query = parsed.success
    ? parsed.data
    : { q: "", status: "all" as const };
  const { items, hasMore } = await listTasks(getDatabase(), user.id, query);
  const last = items.at(-1);
  return (
    <main className="mx-auto min-h-dvh max-w-3xl space-y-5 px-6 py-8">
      <Link href="/workspace" className="text-primary underline">
        My workspace
      </Link>
      <h1 className="text-3xl font-semibold">My tasks</h1>
      <form
        action="/workspace/tasks"
        className="flex flex-wrap items-end gap-3"
      >
        <label className="min-w-0 flex-1">
          Search tasks
          <input
            name="q"
            type="search"
            className="block w-full rounded border border-input bg-surface p-2"
            maxLength={120}
            defaultValue={query.q}
          />
        </label>
        <label>
          Status
          <select
            name="status"
            defaultValue={query.status}
            className="block rounded border border-input bg-surface p-2"
          >
            <option value="all">All tasks</option>
            <option value="open">Open</option>
            <option value="complete">Completed</option>
          </select>
        </label>
        <Button variant="outline" type="submit">
          Apply filters
        </Button>
      </form>
      {!parsed.success && (
        <p role="alert">The filter was invalid. Showing all tasks.</p>
      )}
      <TaskList
        items={items}
        today={localDay(new Date(), (await workspaceSettings()).timeZone)}
      />
      {hasMore && last && (
        <Link
          className="text-primary underline"
          href={{
            pathname: "/workspace/tasks",
            query: {
              q: query.q,
              status: query.status,
              cursor: last.id,
              before: last.createdAt,
            },
          }}
        >
          Older tasks
        </Link>
      )}
    </main>
  );
}
