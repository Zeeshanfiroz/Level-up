import { z } from "zod";
import { clockText } from "@/features/focus/model";
import type { readGoalDetail } from "@/server/goal-detail";
import type { goalTime } from "@/server/goal-measures";
import { PlanForm } from "./form";

const field = "block w-full rounded border border-input bg-surface p-2";
const snapshot = z.object({
  title: z.string(),
  state: z.string(),
  priority: z.string(),
  description: z.string(),
  start: z.string(),
  deadline: z.string().nullable(),
  dailyMinutes: z.number().nullable(),
  weeklyMinutes: z.number().nullable(),
});

export function GoalProgress({
  data,
  time,
  today,
}: {
  data: NonNullable<Awaited<ReturnType<typeof readGoalDetail>>>;
  time: Awaited<ReturnType<typeof goalTime>>;
  today: string;
}) {
  const { goal, completedTasks } = data;
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Progress</h2>
      <p>
        {goal._count.tasks
          ? completedTasks +
            " of " +
            goal._count.tasks +
            " linked tasks complete"
          : "No linked tasks yet."}
      </p>
      <details className="rounded-lg border border-line p-4">
        <summary className="cursor-pointer">
          Last 7 days · {clockText(time.actual)} focused ·{" "}
          {clockText(time.planned)} scheduled
        </summary>
        <table className="mt-3 w-full text-left text-sm tabular-nums">
          <caption className="pb-2 text-left">
            Active time on the day each session finished
          </caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Scheduled</th>
              <th>Focused</th>
            </tr>
          </thead>
          <tbody>
            {time.rows.map((row) => (
              <tr key={row.day}>
                <td>{row.day}</td>
                <td>{clockText(row.planned)}</td>
                <td>{clockText(row.actual)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {goal.measures.map((metric) => {
        const latest = metric.entries[0];
        return (
          <article
            key={metric.id}
            className="space-y-2 rounded-lg border border-line p-4 wrap-anywhere"
          >
            <h3 className="font-semibold">{metric.name}</h3>
            <p>
              {latest
                ? latest.value + " / " + metric.target + " " + metric.unit
                : "Target · " +
                  metric.target +
                  " " +
                  metric.unit +
                  " · No readings yet"}
            </p>
            <details>
              <summary className="cursor-pointer text-primary">
                Record progress
              </summary>
              <PlanForm action="observe" button="Save reading">
                <input type="hidden" name="measureId" value={metric.id} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <label>
                    Current value
                    <input
                      className={field}
                      type="number"
                      name="value"
                      min="-1000000000"
                      max="1000000000"
                      step="any"
                      required
                    />
                  </label>
                  <label>
                    Target
                    <input
                      key={metric.target}
                      className={field}
                      type="number"
                      name="target"
                      min="0"
                      max="1000000000"
                      step="any"
                      defaultValue={metric.target}
                      required
                    />
                  </label>
                  <label>
                    Reading date
                    <input
                      className={field}
                      name="day"
                      type="date"
                      min={goal.start.toISOString().slice(0, 10)}
                      max={today}
                      defaultValue={today}
                      required
                    />
                  </label>
                </div>
              </PlanForm>
            </details>
            {latest && (
              <details>
                <summary className="cursor-pointer">Recent readings</summary>
                <ol>
                  {metric.entries.map((entry) => (
                    <li key={entry.id}>
                      {entry.day.toISOString().slice(0, 10)} · {entry.value} /{" "}
                      {entry.target} {metric.unit}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </article>
        );
      })}
      <details>
        <summary className="cursor-pointer font-semibold">Add a metric</summary>
        <PlanForm action="measure" button="Create metric">
          <input type="hidden" name="goalId" value={goal.id} />
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              Metric name
              <input className={field} name="name" required maxLength={80} />
            </label>
            <label>
              Unit
              <input
                className={field}
                name="unit"
                required
                maxLength={32}
                placeholder="km, pages, sessions"
              />
            </label>
            <label>
              Target value
              <input
                className={field}
                name="target"
                type="number"
                min="0"
                max="1000000000"
                step="any"
                required
              />
            </label>
          </div>
        </PlanForm>
      </details>
      <details>
        <summary className="cursor-pointer">
          Goal history · Version {goal.revision}
        </summary>
        <ol className="divide-y divide-line">
          {goal.versions.map((version) => {
            const item = snapshot.safeParse(version.snapshot);
            if (!item.success)
              return (
                <li key={version.revision}>
                  Version {version.revision} · Details unavailable
                </li>
              );
            const v = item.data;
            return (
              <li key={version.revision} className="py-2 text-sm wrap-anywhere">
                <p>
                  Version {version.revision} ·{" "}
                  {version.recordedAt
                    .toISOString()
                    .slice(0, 16)
                    .replace("T", " ")}{" "}
                  UTC
                </p>
                <p>
                  {v.title} · {v.state} · {v.priority} priority · {v.start} –{" "}
                  {v.deadline ?? "Open-ended"}
                </p>
                {v.description && <p>{v.description}</p>}
                <p>
                  {v.dailyMinutes && v.dailyMinutes + " min/day "}
                  {v.weeklyMinutes && v.weeklyMinutes + " min/week"}
                </p>
              </li>
            );
          })}
        </ol>
      </details>
    </section>
  );
}
