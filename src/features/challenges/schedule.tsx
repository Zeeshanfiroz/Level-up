"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { PlanForm } from "@/features/planning/form";
import { slotList, totalMinutes, type Slot } from "./model";
import { changeSchedule } from "./actions";

export const field =
  "block w-full min-w-0 rounded-md border border-input bg-surface p-2";
export const section = "space-y-3 rounded-xl border border-line bg-surface p-4";

export function Slots({
  value,
  update,
  budget,
}: {
  value: Slot[];
  update: (v: Slot[]) => void;
  budget: number;
}) {
  const valid = slotList.safeParse(value).success;
  const minutes = totalMinutes(value);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Use this daily schedule as often as you like. Add your own personal
        routines here. Saving a template leaves the calendar unchanged.
      </p>
      {value.map((slot, i) => {
        function patch(change: Partial<Slot>) {
          update(value.map((s, j) => (i === j ? { ...s, ...change } : s)));
        }
        return (
          <div
            key={i}
            className="grid min-w-0 grid-cols-2 items-end gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]"
          >
            <label className="col-span-2 min-w-0 sm:col-span-1">
              Block {i + 1}
              <input
                required
                maxLength={120}
                className={field}
                value={slot.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </label>
            <label className="min-w-0">
              From
              <input
                required
                type="time"
                className={field}
                value={slot.from}
                onChange={(e) => patch({ from: e.target.value })}
              />
            </label>
            <label className="min-w-0">
              To
              <input
                required
                type="time"
                className={field}
                value={slot.to}
                onChange={(e) => patch({ to: e.target.value })}
              />
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => update(value.filter((_, j) => j !== i))}
              aria-label={"Remove block " + (i + 1)}
            >
              Remove
            </Button>
          </div>
        );
      })}
      {value.length < 16 && (
        <Button
          variant="outline"
          type="button"
          onClick={() =>
            update([...value, { title: "", from: "08:00", to: "08:30" }])
          }
        >
          Add a block
        </Button>
      )}
      {valid ? (
        <p className="font-medium">
          {minutes} min in this template · {budget} min daily budget
          {minutes > budget &&
            " · This exceeds your budget. Shorten or book only selected blocks."}
        </p>
      ) : (
        <p role="alert">
          Give each block a name and valid times without overlaps.
        </p>
      )}
    </div>
  );
}

type Schedule = { revision: number; slots: Slot[] };
export function SavedSchedule({
  goalId,
  versions,
  budget,
  day,
}: {
  goalId: string;
  versions: Schedule[];
  budget: number;
  day: string;
}) {
  const latest = versions[0];
  const [slots, update] = useState(latest?.slots ?? []);
  const [date, setDate] = useState(day);
  const [busy, run] = useTransition();
  const [message, setMessage] = useState("");
  if (!latest) return null;
  return (
    <section className={section}>
      <h2 className="text-xl font-semibold">
        Daily schedule · version {latest.revision}
      </h2>
      <details>
        <summary className="cursor-pointer text-primary">Edit schedule</summary>
        <fieldset className="space-y-3 py-3" disabled={busy}>
          <Slots value={slots} update={update} budget={budget} />
          {versions.length > 1 && (
            <details>
              <summary className="cursor-pointer">Previous versions</summary>
              {versions.slice(1).map((v) => (
                <div key={v.revision} className="mt-3">
                  <p className="wrap-anywhere">
                    Version {v.revision} ·{" "}
                    {v.slots
                      .map((s) => s.title + " " + s.from + "–" + s.to)
                      .join(", ") || "Empty schedule"}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => update(v.slots)}
                  >
                    Load version {v.revision} into editor
                  </Button>
                </div>
              ))}
            </details>
          )}
          <Button
            type="button"
            disabled={!slotList.safeParse(slots).success}
            onClick={() =>
              run(async () => {
                try {
                  setMessage(
                    (await changeSchedule({
                      id: goalId,
                      revision: latest.revision,
                      slots,
                    }))
                      ? "Schedule saved."
                      : "Schedule changed. Refresh before saving.",
                  );
                } catch {
                  setMessage(
                    "Could not save the schedule. Check your connection.",
                  );
                }
              })
            }
          >
            Save schedule
          </Button>
        </fieldset>
        <p role="status">{message}</p>
      </details>
      {latest.slots.length > 0 && (
        <>
          <label className="block max-w-xs">
            Date to preview
            <input
              type="date"
              className={field}
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <p className="text-sm text-muted">
            Open a saved block to review its date and time, then confirm each
            booking.
          </p>
          {date &&
            latest.slots.map((s, i) => (
              <details key={latest.revision + "-" + i + date}>
                <summary className="cursor-pointer wrap-anywhere">
                  {s.from} – {s.to} · {s.title}
                </summary>
                <PlanForm action="block" button="Add to calendar">
                  <input type="hidden" name="goalId" value={goalId} />
                  <label>
                    Booking title
                    <input
                      className={field}
                      required
                      name="title"
                      maxLength={120}
                      defaultValue={s.title}
                    />
                  </label>
                  <label>
                    Starts at
                    <input
                      className={field}
                      required
                      type="datetime-local"
                      name="start"
                      defaultValue={date + "T" + s.from}
                    />
                  </label>
                  <label>
                    Ends at
                    <input
                      className={field}
                      required
                      type="datetime-local"
                      name="end"
                      defaultValue={date + "T" + s.to}
                    />
                  </label>
                </PlanForm>
              </details>
            ))}
        </>
      )}
    </section>
  );
}
