"use client";
import { useEffect, useRef, useState } from "react";
import { countDays, timelineValues, type Timeline } from "./dates";

const field =
  "mt-1 block w-full min-w-0 rounded-md border border-input bg-surface p-2";
const presets = [30, 60, 90];

export function PlanTimeline({
  value,
  onChange,
  optional = false,
}: {
  value: Timeline;
  onChange: (v: Timeline) => void;
  optional?: boolean;
}) {
  const { start } = value;
  const { days, daysText, end } = timelineValues(value);
  const custom = (text: string) =>
    onChange({ start, basis: "days", value: text });
  const invalid = days === null && (!optional || !!value.value);
  return (
    <div className="space-y-3 sm:col-span-2">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          Start date
          <input
            type="date"
            name="start"
            className={field}
            min="1900-01-01"
            max="9998-12-31"
            required
            value={start}
            onChange={(e) => onChange({ ...value, start: e.target.value })}
          />
        </label>
        <label className="min-w-0">
          {optional ? "Deadline (optional)" : "End date"}
          <input
            type="date"
            name="deadline"
            className={field}
            min={start || "1900-01-01"}
            max="9998-12-31"
            required={!optional}
            value={end}
            onChange={(e) =>
              onChange({ start, basis: "end", value: e.target.value })
            }
          />
        </label>
        <label>
          Number of days
          <input
            type="number"
            min="1"
            max={countDays(start, "9998-12-31") ?? undefined}
            step="1"
            className={field}
            placeholder={optional ? "Open-ended" : "Enter a duration"}
            required={!optional}
            value={daysText}
            onChange={(e) => custom(e.target.value)}
          />
        </label>
        <label>
          Duration shortcuts
          <select
            className={field}
            value={days && presets.includes(days) ? days : ""}
            onChange={(e) => custom(e.target.value)}
          >
            <option value="">Custom</option>
            {presets.map((n) => (
              <option key={n} value={n}>
                {n} days
              </option>
            ))}
          </select>
        </label>
      </div>
      <p aria-live="polite" className="text-sm text-muted">
        {days
          ? days +
            " " +
            (days === 1 ? "day" : "days") +
            " · " +
            start +
            " to " +
            end
          : invalid
            ? "Enter at least one whole day or an end date on or after the start."
            : "Open-ended goal"}{" "}
        Both dates count. Set the number of days or edit the end date.
      </p>
    </div>
  );
}

export function GoalDates({
  start,
  deadline,
}: {
  start: string;
  deadline: string;
}) {
  const [value, setValue] = useState<Timeline>({
    start,
    basis: "end",
    value: deadline,
  });
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = container.current?.closest("form");
    const reset = () => setValue({ start, basis: "end", value: deadline });
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [start, deadline]);
  return (
    <div ref={container} className="sm:col-span-2">
      <PlanTimeline value={value} onChange={setValue} optional />
    </div>
  );
}
