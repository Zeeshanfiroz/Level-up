"use client";

import { useState, useTransition, type FormEvent } from "react";
import type { readRoutines } from "@/server/routines";
import { Button } from "@/components/ui/button";
import { savePlan, saveRecord } from "./actions";

type Routine = Awaited<ReturnType<typeof readRoutines>>["items"][number];
const input =
  "block w-full rounded-md border border-input bg-surface px-3 py-2";
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function useSubmission(action: typeof savePlan, clear = false) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      data = new FormData(form);
    setMessage("");
    start(async () => {
      try {
        const result = await action(data);
        if (clear && result.ok) form.reset();
        setMessage(result.message);
      } catch {
        setMessage("Connection interrupted. Refresh to check your entry.");
      }
    });
  }
  return { pending, message, submit };
}

export function RoutineForm({
  day,
  routine,
}: {
  day: string;
  routine?: Routine;
}) {
  const plan = routine?.latest;
  const { pending, message, submit } = useSubmission(savePlan, !routine);
  return (
    <form onSubmit={submit} className="space-y-4">
      {routine && (
        <>
          <input type="hidden" name="id" value={routine.id} />
          <input type="hidden" name="revision" value={routine.revision} />
        </>
      )}
      <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2">
          Routine name
          <input
            className={input}
            name="title"
            required
            maxLength={120}
            defaultValue={plan?.title}
          />
        </label>
        <label>
          Type
          <select
            className={input}
            name="kind"
            defaultValue={plan?.kind ?? "habit"}
          >
            <option value="habit">Habit</option>
            <option value="task">Recurring task</option>
          </select>
        </label>
        <label>
          Start date
          <input
            className={input}
            type="date"
            name="anchor"
            required
            defaultValue={plan?.anchor ?? day}
          />
        </label>
        <label>
          Repeat every
          <input
            className={input}
            type="number"
            min={1}
            max={365}
            name="interval"
            required
            defaultValue={plan?.interval ?? 1}
          />
        </label>
        <label>
          Period
          <select
            className={input}
            name="frequency"
            defaultValue={plan?.frequency ?? "daily"}
          >
            <option value="daily">Days</option>
            <option value="weekly">Weeks</option>
            <option value="monthly">Months</option>
          </select>
        </label>
        <fieldset className="sm:col-span-2">
          <legend>Active days</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {days.map((label, index) => (
              <label key={label}>
                <input
                  type="checkbox"
                  name="weekdays"
                  value={index}
                  defaultChecked={plan?.weekdays.includes(index) ?? true}
                />{" "}
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Measure
          <select
            className={input}
            name="unit"
            defaultValue={plan?.unit ?? "completion"}
          >
            <option value="completion">Completion</option>
            <option value="quantity">Quantity</option>
            <option value="minutes">Minutes</option>
          </select>
        </label>
        <label>
          Daily target
          <input
            className={input}
            type="number"
            name="target"
            min={1}
            max={100000}
            required
            defaultValue={plan?.target ?? 1}
          />
        </label>
        {routine && (
          <label>
            <input
              type="checkbox"
              name="paused"
              defaultChecked={plan?.paused}
            />{" "}
            Pause this routine
          </label>
        )}
        <p className="text-sm text-muted sm:col-span-2">
          Recurring tasks use one completion. Habits can also track quantities
          or minutes.
          {routine &&
            " Edits apply from the next local day or the scheduled start date."}
        </p>
        <Button type="submit">
          {routine ? "Save schedule" : "Create routine"}
        </Button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}

function EntryForm({ routine, day }: { routine: Routine; day: string }) {
  const { pending, message, submit } = useSubmission(saveRecord);
  const { plan } = routine;
  return (
    <form onSubmit={submit} className="space-y-2">
      <input type="hidden" name="id" value={routine.id} />
      <input type="hidden" name="day" value={day} />
      <fieldset disabled={pending} className="flex flex-wrap items-end gap-3">
        <label>
          Amount
          <input
            className={input}
            type="number"
            min={0}
            max={plan.unit === "completion" ? 1 : 100000}
            name="amount"
            required
            defaultValue={routine.amount}
          />
        </label>
        <label>
          Entry type
          <select
            className={input}
            name="disposition"
            defaultValue={
              ["skipped", "cancelled"].includes(routine.status)
                ? routine.status
                : "recorded"
            }
          >
            <option value="recorded">Record progress</option>
            <option value="skipped">Skip</option>
            <option value="cancelled">Cancel occurrence</option>
          </select>
        </label>
        <Button type="submit" variant="outline">
          Save entry
        </Button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}

export function RoutineCard({
  routine,
  day,
}: {
  routine: Routine;
  day: string;
}) {
  return (
    <article className="space-y-3 border-t border-line py-5">
      <h2 className="text-xl font-semibold wrap-anywhere">
        {routine.plan.title}
      </h2>
      <p>
        {routine.status} · {routine.amount} / {routine.plan.target}{" "}
        {routine.plan.unit} · {routine.timeZone}
      </p>
      {routine.canRecord && <EntryForm routine={routine} day={day} />}
      <details>
        <summary className="cursor-pointer text-primary">Edit schedule</summary>
        <p className="my-3 text-sm text-muted">
          Latest schedule starts {routine.effectiveFrom}.
        </p>
        <RoutineForm key={routine.revision} routine={routine} day={day} />
      </details>
    </article>
  );
}
