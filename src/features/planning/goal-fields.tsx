const field = "block w-full rounded border border-input bg-surface p-2";
export function GoalFields({
  today,
  goal,
}: {
  today: string;
  goal?: {
    title: string;
    start: Date;
    deadline: Date;
    dailyMinutes: number | null;
    weeklyMinutes: number | null;
  };
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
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
      <label>
        Start date
        <input
          className={field}
          name="start"
          type="date"
          required
          defaultValue={goal?.start.toISOString().slice(0, 10) ?? today}
        />
      </label>
      <label>
        Deadline
        <input
          className={field}
          name="deadline"
          type="date"
          required
          defaultValue={goal?.deadline.toISOString().slice(0, 10)}
        />
      </label>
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
