import { GoalDates } from "./timeline";
import { goalStates } from "./model";
const field = "block w-full rounded border border-input bg-surface p-2";
export function GoalFields({
  today,
  goal,
}: {
  today: string;
  goal?: {
    title: string;
    start: Date;
    deadline: Date | null;
    state: string;
    description: string;
    priority: string;
    revision: number;
    dailyMinutes: number | null;
    weeklyMinutes: number | null;
  };
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {goal && <input type="hidden" name="revision" value={goal.revision} />}
      <label className="sm:col-span-2">
        Goal title
        <input
          className={field}
          name="title"
          maxLength={120}
          required
          defaultValue={goal?.title}
        />
      </label>
      <label className="sm:col-span-2">
        Description
        <textarea
          name="description"
          className={field}
          defaultValue={goal?.description}
          maxLength={2000}
        />
      </label>
      <label>
        Goal status
        <select
          className={field}
          name="state"
          defaultValue={goal?.state ?? "active"}
        >
          {goalStates.map((state) => (
            <option key={state} value={state}>
              {state[0]?.toUpperCase() + state.slice(1)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Goal priority
        <select
          className={field}
          name="priority"
          defaultValue={goal?.priority ?? "normal"}
        >
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>
      </label>
      <GoalDates
        key={goal?.revision ?? 0}
        start={goal?.start.toISOString().slice(0, 10) ?? today}
        deadline={goal?.deadline?.toISOString().slice(0, 10) ?? ""}
      />
      <label>
        Daily target (minutes)
        <input
          className={field}
          name="dailyMinutes"
          type="number"
          min={1}
          max={1440}
          defaultValue={goal?.dailyMinutes ?? ""}
        />
      </label>
      <label>
        Weekly target (minutes)
        <input
          className={field}
          name="weeklyMinutes"
          type="number"
          min={1}
          max={10080}
          defaultValue={goal?.weeklyMinutes ?? ""}
        />
      </label>
    </div>
  );
}
