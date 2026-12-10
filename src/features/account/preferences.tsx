"use client";

import { useLayoutEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { AccountSettings } from "./settings";

const inputClass =
  "mt-1 w-full rounded-md border border-input bg-surface px-3 py-2";

export function AccountPreferences({ initial }: { initial: AccountSettings }) {
  const [theme, setTheme] = useState(initial.theme);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [theme]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const value = data.get("theme");
      if (value !== "light" && value !== "dark" && value !== "system") return;
      const response = await fetch("/api/account/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: value,
          dailyMinutes: Number(data.get("dailyMinutes")),
          timeZone: data.get("timeZone"),
        }),
      });
      if (!response.ok) {
        setMessage(
          response.status === 400
            ? "Check the time zone and daily time budget."
            : response.status === 401
              ? "Your session expired. Sign in again to save."
              : "Could not save your settings. Try again.",
        );
        return;
      }
      setTheme(value);
      setMessage("Settings saved.");
    } catch {
      setMessage("Could not reach your workspace. Try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="max-w-lg space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <legend className="text-xl font-semibold">Planning preferences</legend>
        <label className="block">
          Daily time budget (minutes)
          <input
            className={inputClass}
            name="dailyMinutes"
            type="number"
            min="15"
            max="1440"
            required
            defaultValue={initial.dailyMinutes}
          />
        </label>
        <label className="block">
          Time zone
          <input
            className={inputClass}
            name="timeZone"
            required
            maxLength={100}
            defaultValue={initial.timeZone}
            aria-describedby="zone-hint"
          />
        </label>
        <p className="text-sm text-muted" id="zone-hint">
          Use a time zone such as Asia/Kolkata or Europe/London.
        </p>
        <label className="block">
          Workspace theme
          <select
            className={inputClass}
            name="theme"
            defaultValue={initial.theme}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <Button type="submit">{busy ? "Saving…" : "Save settings"}</Button>
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}
