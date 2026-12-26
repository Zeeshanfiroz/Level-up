"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Conversation } from "@/features/coach/conversation";
import { changeRoadmap } from "./actions";
import {
  type Availability,
  type Step,
  type RoadmapInput,
  minutes,
} from "./model";

const field =
  "mt-1 block min-w-0 w-full rounded border border-input bg-background p-2";
const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
function useSave() {
  const [message, setMessage] = useState("");
  const [pending, transition] = useTransition();
  function save(data: unknown, success: string) {
    transition(async () => {
      try {
        setMessage((await changeRoadmap(data)) ?? success);
      } catch {
        setMessage("Could not confirm your changes. Refresh before retrying.");
      }
    });
  }
  return {
    save,
    pending,
    status: (
      <p role="status" className="text-sm">
        {pending ? "Saving…" : message}
      </p>
    ),
  };
}

export function AvailabilityForm({
  rows,
  revision,
}: {
  rows: Availability;
  revision: number;
}) {
  const [slots, setSlots] = useState(rows);
  const { save, pending, status } = useSave();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({ availability: slots, revision }, "Availability saved.");
      }}
    >
      <fieldset className="space-y-3 py-3" disabled={pending}>
        <WindowEditor slots={slots} setSlots={setSlots} />
        <Button type="submit">Save availability</Button>
      </fieldset>
      {status}
    </form>
  );
}

export function WindowEditor({
  slots,
  setSlots,
}: {
  slots: Availability;
  setSlots: (v: Availability) => void;
}) {
  function update(index: number, values: Partial<Availability[number]>) {
    setSlots(
      slots.map((row, i) => (i === index ? { ...row, ...values } : row)),
    );
  }
  return (
    <div className="space-y-2">
      {slots.map((row, index) => (
        <div
          key={index}
          className="grid grid-cols-2 items-end gap-2 sm:grid-cols-4"
        >
          <label>
            Weekday
            <select
              className={field}
              value={row.weekday}
              onChange={(e) =>
                update(index, { weekday: Number(e.target.value) })
              }
            >
              {weekdays.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Available from
            <input
              required
              type="time"
              className={field}
              value={row.from}
              onChange={(e) => update(index, { from: e.target.value })}
            />
          </label>
          <label>
            Available until
            <input
              required
              type="time"
              className={field}
              value={row.to}
              onChange={(e) => update(index, { to: e.target.value })}
            />
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={() => setSlots(slots.filter((_, i) => i !== index))}
          >
            Remove window
          </Button>
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        disabled={slots.length >= 28}
        onClick={() =>
          setSlots([
            ...slots,
            { weekday: (slots.length + 1) % 7, from: "09:00", to: "10:00" },
          ])
        }
      >
        Add window
      </Button>
    </div>
  );
}
type Task = { id: string; title: string };
export function Dependencies({
  tasks,
  links,
}: {
  tasks: Task[];
  links: { task: Task; prerequisite: Task }[];
}) {
  const { save, pending, status } = useSave();
  return (
    <div className="space-y-3 py-3">
      {tasks.length < 2 ? (
        <p>At least two open tasks are needed to add a prerequisite.</p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            save(
              {
                taskId: form.get("task"),
                prerequisiteId: form.get("prior"),
                remove: false,
              },
              "Prerequisite saved.",
            );
          }}
        >
          <fieldset
            disabled={pending}
            className="grid items-end gap-3 sm:grid-cols-3"
          >
            {["task", "prior"].map((name) => (
              <label key={name} className="min-w-0">
                {name === "task" ? "Task to schedule" : "Must follow"}
                <select className={field} required name={name} defaultValue="">
                  <option value="" disabled>
                    Choose a task
                  </option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <Button type="submit">Add prerequisite</Button>
          </fieldset>
        </form>
      )}
      <ul>
        {links.map(({ task, prerequisite }) => (
          <li
            key={task.id + prerequisite.id}
            className="flex flex-wrap items-center justify-between gap-2 py-2"
          >
            <span className="wrap-anywhere">
              {prerequisite.title} → {task.title}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() =>
                save(
                  {
                    taskId: task.id,
                    prerequisiteId: prerequisite.id,
                    remove: true,
                  },
                  "Prerequisite removed.",
                )
              }
            >
              Remove prerequisite
            </Button>
          </li>
        ))}
      </ul>
      {status}
    </div>
  );
}

export function Preview({
  initial,
  version,
  first,
  last,
  draft,
  goalNames,
  capacity,
  gap,
  aiAvailable,
}: {
  initial: Step[];
  version: number;
  first: string;
  last: string;
  draft: boolean;
  goalNames: Record<string, string>;
  capacity: number;
  gap: number;
  aiAvailable: boolean;
}) {
  const [items, setItems] = useState(initial);
  const [pause, setPause] = useState(gap);
  const [start, setStart] = useState(first);
  const { save, pending, status } = useSave();
  function update(key: string, values: Partial<Step>) {
    setItems(
      items.map((item) =>
        item.key === key ? { ...item, ...values, edited: true } : item,
      ),
    );
  }
  function act(action: RoadmapInput["action"]) {
    if (
      action === "discard" &&
      !window.confirm(
        "Discard the draft? Earlier versions will stay in history.",
      )
    )
      return;
    save(
      { action, version, start, items, breakMinutes: pause },
      action === "approve"
        ? "Plan approved. Open the calendar to review it."
        : "Plan saved.",
    );
  }
  const selected = items.filter((i) => !i.omitted);
  const days = [...new Set(selected.map((i) => i.day))].sort();
  return (
    <div className="space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <label className="block max-w-xs">
          Break between blocks (minutes)
          <input
            type="number"
            min={0}
            max={60}
            className={field}
            value={pause}
            disabled={draft}
            onChange={(e) => setPause(Number(e.target.value))}
          />
        </label>
        {!draft ? (
          <label className="block max-w-xs">
            Week starting
            <input
              className={field}
              type="date"
              value={start}
              min={first}
              max="9998-12-20"
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
        ) : (
          <>
            <p>
              Draft {version} · {first} – {last}. Edit a title or time to keep
              that step during regeneration.
            </p>
            {items.length > 0 && (
              <Conversation
                items={items}
                apply={setItems}
                available={aiAvailable}
              />
            )}
            <ol className="space-y-3">
              {items.map((item, index) => (
                <li
                  key={item.key}
                  className="space-y-3 rounded-lg border border-line bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="wrap-anywhere">
                      {index + 1}. {goalNames[item.goalId] ?? "Inactive goal"}
                    </strong>
                    <label>
                      <input
                        type="checkbox"
                        disabled={Boolean(item.original)}
                        checked={!item.omitted}
                        onChange={(e) =>
                          update(item.key, { omitted: !e.target.checked })
                        }
                      />{" "}
                      Include step
                    </label>
                  </div>
                  {item.original && (
                    <p className="text-sm text-muted">
                      Currently booked {item.original.day} ·{" "}
                      {item.original.from}–{item.original.to}
                    </p>
                  )}
                  <label className="block">
                    Roadmap step
                    <textarea
                      rows={2}
                      className={field + " resize-y [field-sizing:content]"}
                      required
                      maxLength={120}
                      value={item.title}
                      onChange={(e) =>
                        update(item.key, { title: e.target.value })
                      }
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <label className="col-span-2 sm:col-span-1">
                      Day
                      <input
                        className={field}
                        type="date"
                        value={item.day}
                        min={first}
                        max={last}
                        onChange={(e) =>
                          update(item.key, { day: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Start time
                      <input
                        type="time"
                        className={field}
                        value={item.from}
                        onChange={(e) =>
                          update(item.key, { from: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      End time
                      <input
                        type="time"
                        className={field}
                        value={item.to}
                        onChange={(e) =>
                          update(item.key, { to: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  {item.edited && (
                    <span className="text-sm text-muted">
                      Kept on regeneration
                    </span>
                  )}
                </li>
              ))}
            </ol>
            {days.length > 0 && (
              <section>
                <h3 className="font-semibold">Proposed schedule</h3>
                {days.map((day) => (
                  <p key={day}>
                    {day} ·{" "}
                    {selected
                      .filter((i) => i.day === day)
                      .reduce(
                        (n, item) => n + minutes(item.to) - minutes(item.from),
                        0,
                      )}{" "}
                    min
                  </p>
                ))}
                <p className="text-sm text-muted">
                  The shared {capacity}-minute daily limit includes existing
                  calendar blocks.
                </p>
              </section>
            )}
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={draft ? "outline" : "default"}
            onClick={() => act("generate")}
          >
            {draft ? "Regenerate suggestions" : "Preview roadmap"}
          </Button>
          {!draft && (
            <Button variant="outline" onClick={() => act("replan")}>
              Replan upcoming tasks
            </Button>
          )}
          {draft && (
            <>
              <Button variant="outline" onClick={() => act("save")}>
                Save edits
              </Button>
              <Button variant="outline" onClick={() => act("discard")}>
                Discard draft
              </Button>
              <Button
                disabled={!selected.length}
                onClick={() => act("approve")}
              >
                Approve schedule
              </Button>
            </>
          )}
        </div>
      </fieldset>
      {status}
    </div>
  );
}
