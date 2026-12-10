"use client";

import { useState, type FormEvent } from "react";
import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { settingsSchema, type AccountSettings } from "./settings";

const auth = createAuthClient();

export function AccountSettingsForm({ initial }: { initial: AccountSettings }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const parsed = settingsSchema.safeParse({
      timeZone: String(data.get("timeZone") ?? "").trim(),
      dailyMinutes: Number(data.get("dailyMinutes")),
      theme: data.get("theme"),
    });
    setError("");
    setStatus("");
    if (!parsed.success) {
      setError("Enter a valid time zone, daily capacity and theme.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/account/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (!response.ok) throw new Error("Save failed");
      setStatus("Settings saved.");
    } catch {
      setError("Settings could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await auth.signOut();
      if (result.error) throw new Error("Sign out failed");
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2";

  return (
    <section className="space-y-5 rounded-xl border border-line bg-surface p-5">
      <form className="space-y-4" onSubmit={save}>
        <label className="block space-y-1">
          <span>Time zone</span>
          <input
            name="timeZone"
            required
            defaultValue={initial.timeZone}
            maxLength={100}
            className={inputClass}
          />
          <span className="block text-xs text-muted">
            Example: Asia/Kolkata
          </span>
        </label>
        <label className="block space-y-1">
          <span>Daily capacity (minutes)</span>
          <input
            name="dailyMinutes"
            required
            type="number"
            min={15}
            max={1440}
            step={1}
            defaultValue={initial.dailyMinutes}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span>Theme preference</span>
          <select
            name="theme"
            defaultValue={initial.theme}
            className={inputClass}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
          <span className="block text-xs text-muted">
            Saved for future use. The preview still follows your system theme.
          </span>
        </label>
        <Button type="submit" disabled={busy}>
          Save settings
        </Button>
      </form>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
      <Button type="button" variant="outline" disabled={busy} onClick={signOut}>
        Sign out
      </Button>
    </section>
  );
}
