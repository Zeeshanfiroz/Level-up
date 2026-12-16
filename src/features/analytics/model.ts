export type Activity = {
  day: string;
  tracked: boolean;
  due: number;
  done: number;
  completed: number;
  routines: number;
  met: number;
  actual: number;
  planned: number;
  xp: number;
  recovery: boolean;
};

export function ratio(count: number, total: number) {
  return total ? Math.round((100 * count) / total) + "%" : "—";
}

export function hasActivity(row: Activity) {
  return row.xp > 0 || row.completed > 0 || row.met > 0 || row.actual > 0;
}

export function summarize(rows: Activity[]) {
  const known = rows.filter((row) => row.tracked);
  const sum = (
    field:
      | "due"
      | "done"
      | "routines"
      | "met"
      | "actual"
      | "planned"
      | "xp"
      | "completed",
  ) => known.reduce((total, row) => total + row[field], 0);
  const active = known.filter(hasActivity).length;
  const total = sum("due") + sum("routines");
  const done = sum("done") + sum("met");
  return {
    active,
    tracked: known.length,
    consistency: ratio(active, known.length),
    total,
    done,
    completion: ratio(done, total),
    completed: sum("completed"),
    met: sum("met"),
    actual: sum("actual"),
    planned: sum("planned"),
    xp: sum("xp"),
    bestFocus: known.reduce<Activity | null>(
      (best, row) => (row.actual > (best?.actual ?? 0) ? row : best),
      null,
    ),
  };
}
