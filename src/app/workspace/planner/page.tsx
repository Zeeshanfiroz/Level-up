import Link from "next/link";
import { Icon } from "@/components/ui/identity";
import { getDatabase } from "@/server/db";
import { requireUser } from "@/server/session";

export const metadata = { title: "Planner · LevelUp" };
export default async function Planner() {
  const { id: userId } = await requireUser();
  const latest = await getDatabase().planVersion.findFirst({
    where: { userId },
    orderBy: { version: "desc" },
    select: { status: true },
  });
  const draft = latest?.status === "draft";
  return (
    <main className="wrap max-w-5xl space-y-7">
      <header>
        <p className="eyebrow">Plan ahead</p>
        <h1>Planner</h1>
      </header>
      <Link
        href={draft ? "/workspace/roadmap" : "/workspace/coach"}
        className="flex items-center gap-4 rounded-3xl bg-accent p-6 text-accent-foreground"
      >
        <Icon name="coach" size={30} />
        <div className="flex-1">
          <h2 className="text-xl font-semibold">
            {draft ? "Review your draft" : "Start a plan with Coach"}
          </h2>
          <p className="mt-1 text-sm">
            {draft
              ? "Check times, request edits and approve your schedule."
              : "Describe a goal to build a schedule around your week."}
          </p>
        </div>
        <Icon name="arrow" />
      </Link>
      <div className="grid gap-4 sm:grid-cols-2">
        {(
          [
            [
              "roadmap",
              "progress",
              "Plan my week",
              "Hours, prerequisites and editable previews",
            ],
            ["calendar", "planner", "My calendar", "Bookings and deadlines"],
            [
              "goals",
              "goals",
              "Manage goals",
              "Personal plans, metrics and milestones",
            ],
            [
              "tasks",
              "tasks",
              "Task list",
              "All tasks, priorities and checklists",
            ],
            [
              "routines",
              "today",
              "Routines",
              "Daily habits and recurring work",
            ],
            [
              "goals/challenges",
              "coach",
              "Templates",
              "Optional guided challenges",
            ],
          ] as const
        ).map(([path, icon, title, description]) => (
          <Link
            key={path}
            href={"/workspace/" + path}
            className="panel flex items-start gap-4 hover:border-primary"
          >
            <span className="rounded-xl bg-accent p-3 text-primary">
              <Icon name={icon} />
            </span>
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
