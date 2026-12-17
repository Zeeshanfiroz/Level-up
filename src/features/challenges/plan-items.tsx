"use client";
import { Button } from "@/components/ui/button";
import { endForDays } from "@/features/planning/dates";
import { field, section } from "./schedule";

export type PlanItem = { day: number; title: string };

export function PlanItems({
  kind,
  items,
  update,
  start,
  days,
  template = false,
}: {
  kind: "Milestone" | "Task";
  items: PlanItem[];
  update: (list: PlanItem[]) => void;
  start: string;
  days: number | null;
  template?: boolean;
}) {
  const milestone = kind === "Milestone";
  const maxItems = 100;
  const header = template ? "Milestone preview" : kind + "s";
  return (
    <details className={section} open={!template || undefined}>
      <summary className="cursor-pointer font-semibold">
        {header} ({items.length})
      </summary>
      <p className="text-sm text-muted">
        {milestone
          ? "Describe a result you want to reach."
          : "List actions you can complete. They’ll appear in My tasks and the calendar."}{" "}
        Day 1 is your start date.
      </p>
      {items.map((item, i) => {
        const date =
          days && item.day <= days ? endForDays(start, item.day) : null;
        const patch = (change: Partial<PlanItem>) =>
          update(
            items.map((old, j) => (i === j ? { ...old, ...change } : old)),
          );
        return (
          <div
            key={i}
            className="grid gap-2 sm:grid-cols-[7rem_minmax(0,1fr)_auto] sm:items-end"
          >
            <label>
              {kind} day {i + 1}
              <input
                type="number"
                min={1}
                max={days ?? undefined}
                required
                value={item.day || ""}
                className={field}
                aria-invalid={!date}
                onChange={(e) => patch({ day: Number(e.target.value) })}
              />
            </label>
            <label>
              {kind} {i + 1}
              {date ? " · " + date : ""}
              <input
                required
                maxLength={120}
                className={field}
                value={item.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={template && items.length === 1}
              aria-label={"Remove " + kind.toLowerCase() + " " + (i + 1)}
              onClick={() => update(items.filter((_, j) => i !== j))}
            >
              Remove
            </Button>
            {!date && days && (
              <p className="text-sm text-primary sm:col-span-3">
                Choose a day between 1 and {days} for this {kind.toLowerCase()}.
              </p>
            )}
          </div>
        );
      })}
      {items.length < maxItems ? (
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            update([...items, { title: "", day: milestone ? (days ?? 1) : 1 }])
          }
        >
          Add {kind.toLowerCase()}
        </Button>
      ) : (
        <p>Save the plan to add more from the goal page.</p>
      )}
    </details>
  );
}
