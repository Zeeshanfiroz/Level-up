"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { changeRecovery } from "./actions";

export function RecoveryForm({ today }: { today: string }) {
  const [pending, start] = useTransition(),
    [message, setMessage] = useState("");
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          try {
            setMessage(await changeRecovery(data));
          } catch {
            setMessage("Could not save your recovery day. Try again.");
          }
        });
      }}
    >
      <fieldset className="flex flex-wrap items-end gap-3" disabled={pending}>
        <label>
          Recovery date
          <input
            className="block rounded border border-input bg-surface p-2"
            type="date"
            name="day"
            required
            defaultValue={today}
            max={today}
          />
        </label>
        <label>
          Change
          <select
            className="block rounded border border-input bg-surface p-2"
            name="operation"
          >
            <option value="add">Mark recovery day</option>
            <option value="remove">Remove recovery day</option>
          </select>
        </label>
        <Button type="submit" variant="outline">
          Save recovery day
        </Button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}
