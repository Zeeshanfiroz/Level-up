"use client";
import { useState, useTransition, useRef } from "react";
import { Button } from "@/components/ui/button";
import { addPractice } from "./actions";
import { practiceInput, trackerNames } from "./trackers";
import { field, section } from "./schedule";

export function PracticeForm({
  goalId,
  today,
  start,
}: {
  goalId: string;
  today: string;
  start: string;
}) {
  const [kind, selectKind] = useState("dsa"),
    [message, setMessage] = useState("");
  const request = useRef("");
  const [pending, run] = useTransition();
  const ratings = ["core", "interview", "speaking"].includes(kind);
  const counts = kind === "aptitude" || kind === "assessment";
  const states =
    kind === "application"
      ? ["saved", "applied", "interview", "offer", "closed"]
      : kind === "dsa"
        ? ["attempted", "solved", "revise"]
        : ["planned", "practicing", "complete"];
  return (
    <form
      className={section}
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget,
          data = new FormData(form);
        request.current ||= crypto.randomUUID();
        const details: Record<string, unknown> = { kind };
        for (const [key, value] of data) {
          if (key === "title" || key === "day") continue;
          details[key] = ["minutes", "score", "attempts", "correct"].includes(
            key,
          )
            ? Number(value)
            : value || null;
        }
        const result = practiceInput.safeParse({
          id: request.current,
          goalId,
          title: data.get("title"),
          day: data.get("day"),
          details,
        });
        if (!result.success) {
          setMessage(
            "Check your entry. Correct answers cannot exceed attempts.",
          );
          return;
        }
        run(async () => {
          try {
            if (await addPractice(result.data)) {
              form.reset();
              request.current = "";
              setMessage("Practice recorded.");
            } else
              setMessage(
                "Check the date and make sure this challenge is available.",
              );
          } catch {
            setMessage(
              "Could not save your entry. Check your connection and retry.",
            );
          }
        });
      }}
    >
      <h2 className="text-xl font-semibold">Practice trackers</h2>
      <fieldset
        disabled={pending}
        className="grid min-w-0 gap-3 sm:grid-cols-2"
      >
        <label>
          Tracker
          <select
            className={field}
            value={kind}
            onChange={(e) => {
              selectKind(e.target.value);
              setMessage("");
            }}
          >
            {Object.entries(trackerNames).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Activity date
          <input
            type="date"
            required
            name="day"
            className={field}
            min={start}
            max={today}
            defaultValue={today}
          />
        </label>
        <label className="sm:col-span-2">
          Entry title
          <input name="title" className={field} required maxLength={120} />
        </label>
        {kind === "dsa" && (
          <>
            <label>
              Topic
              <input name="topic" required className={field} maxLength={120} />
            </label>
            <label>
              Platform
              <input
                name="platform"
                required
                className={field}
                maxLength={120}
              />
            </label>
            <label>
              Difficulty
              <select name="difficulty" className={field}>
                {["easy", "medium", "hard"].map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {["dsa", "application", "core", "project"].includes(kind) && (
          <label>
            Status
            <select key={kind} name="status" className={field}>
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        {(kind === "dsa" || kind === "application") && (
          <label>
            {kind === "dsa" ? "Revision date" : "Follow-up date"}
            <input type="date" name="review" className={field} />
          </label>
        )}
        {ratings && (
          <label>
            Self-rating (1–5)
            <input
              name="score"
              type="number"
              className={field}
              min={1}
              max={5}
              required
            />
          </label>
        )}
        {counts && (
          <>
            <label>
              Attempted questions
              <input
                type="number"
                min={1}
                max={10000}
                name="attempts"
                className={field}
                required
              />
            </label>
            <label>
              Correct answers
              <input
                type="number"
                min={0}
                max={10000}
                name="correct"
                className={field}
                required
              />
            </label>
          </>
        )}
        {["assessment", "speaking", "interview"].includes(kind) && (
          <label>
            Practice minutes
            <input
              name="minutes"
              type="number"
              className={field}
              required
              min={1}
              max={1440}
            />
          </label>
        )}
      </fieldset>
      <p className="text-sm text-muted">
        Record another entry when the status changes. These notes stay separate
        from timer totals and your goal readings.
      </p>
      <Button type="submit" disabled={pending}>
        Record practice
      </Button>
      <p role="status">{message}</p>
    </form>
  );
}
