import { hasActivity, type Activity } from "./model";
import { clockText } from "@/features/focus/model";

export function ActivityChart({ rows }: { rows: Activity[] }) {
  const peak = Math.max(1, ...rows.flatMap((d) => [d.planned, d.actual]));
  return (
    <figure className="space-y-3">
      <figcaption className="flex flex-wrap items-center gap-4 text-sm text-muted">
        <span>
          <span className="mr-1 inline-block size-3 rounded-sm border border-input bg-accent" />
          Planned
        </span>
        <span>
          <span className="mr-1 inline-block size-3 rounded-sm bg-primary" />
          Focused
        </span>
        <span className="ml-auto tabular-nums">Peak {clockText(peak)}</span>
      </figcaption>
      <ol className="flex gap-0.5 border-b border-line sm:gap-2">
        {rows.map((d) => {
          const label =
            d.day +
            " · " +
            (d.tracked
              ? clockText(d.planned) +
                " planned, " +
                clockText(d.actual) +
                " focused"
              : "No records");
          return (
            <li key={d.day} className="min-w-0 flex-1" title={label}>
              <span className="sr-only">{label}</span>
              <div
                className="flex h-24 items-end justify-center sm:gap-0.5"
                aria-hidden="true"
              >
                {d.tracked ? (
                  <>
                    <span
                      className="w-1/2 max-w-5 rounded-t-sm bg-accent"
                      style={{
                        height: (100 * d.planned) / peak + "%",
                        border: d.planned
                          ? "1px solid var(--input)"
                          : undefined,
                      }}
                    />
                    <span
                      className="w-1/2 max-w-5 rounded-t-sm bg-primary"
                      style={{ height: (100 * d.actual) / peak + "%" }}
                    />
                  </>
                ) : (
                  <span className="text-xs text-muted">–</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <div
        className="flex gap-0.5 sm:gap-2"
        aria-label="Daily activity"
        role="group"
      >
        {rows.map((d) => {
          const count =
            Number(d.completed > 0) + Number(d.met > 0) + Number(d.actual > 0);
          const style = !d.tracked
            ? "border border-dashed border-input"
            : count >= 3
              ? "bg-primary"
              : count === 2
                ? "bg-primary/70"
                : hasActivity(d)
                  ? "bg-primary/40"
                  : "bg-line";
          const label =
            d.day +
            " · " +
            (!d.tracked
              ? "No records"
              : count + " active categories, " + d.xp + " XP");
          return (
            <span key={d.day} className="min-w-0 flex-1" title={label}>
              <span className="sr-only">{label}</span>
              <span className={"block h-3 rounded-sm " + style} />
            </span>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>{rows[0]?.day}</span>
        <span>{rows.at(-1)?.day}</span>
      </div>
      <p className="text-xs text-muted">
        Darker activity cells in light mode and brighter ones in dark mode
        indicate more kinds of activity. Tasks, routines and focus count once
        each. Dashed cells have no history.
      </p>
    </figure>
  );
}
