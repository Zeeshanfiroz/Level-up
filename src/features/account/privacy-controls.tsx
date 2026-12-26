"use client";
import { clearDrafts } from "@/features/daily/storage";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PrivacyControls({
  marker,
  recent,
}: {
  marker: string;
  recent: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState(
    recent ? "" : "Sign in again to continue.",
  );
  async function handle(action: "export" | "delete") {
    if (!recent || pending) return;
    if (
      action === "delete" &&
      (confirmation !== "DELETE" ||
        !window.confirm(
          "Permanently delete your LevelUp account and all workspace data? You cannot undo this.",
        ))
    )
      return;
    setPending(true);
    setMessage(
      action === "delete" ? "Deleting account…" : "Preparing download…",
    );
    try {
      const response = await fetch("/api/account/privacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          marker,
          ...(action === "delete" && { confirmation }),
        }),
      });
      if (!response.ok) {
        if (response.status === 409)
          setMessage(
            "Your account or session changed. Reload this page and check the signed-in account.",
          );
        else if (response.status === 429)
          setMessage("Too many attempts. Please wait one minute.");
        else if ([401, 403].includes(response.status))
          setMessage("Sign out and sign in again to continue.");
        else
          setMessage(
            "Could not complete this request. Check your input and try again.",
          );
        return;
      }
      if (action === "delete") {
        clearDrafts();
        window.location.replace("/");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "levelup-workspace.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setMessage(
        "Your download has started. Store the file somewhere private.",
      );
    } catch {
      setMessage(
        "The connection was interrupted. Reload to check your account before trying again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-xl font-semibold">Export my data</h2>
        <p>
          Download a private JSON file with your profile, preferences, plans,
          activity and history. Sign-in credentials and browser-only guest tasks
          are excluded.
        </p>
        <Button
          type="button"
          disabled={!recent || pending}
          onClick={() => handle("export")}
        >
          Download my data
        </Button>
      </section>
      <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
        <h2 className="text-xl font-semibold">Delete my account</h2>
        <p>
          This permanently removes your LevelUp profile, workspace and history
          from the live database and ends all sessions. Your Google account,
          downloaded files and local guest tasks stay intact. Existing backups
          may keep a copy until they expire.
        </p>
        <label className="block">
          Type DELETE to confirm
          <input
            autoComplete="off"
            spellCheck={false}
            disabled={!recent || pending}
            className="mt-1 block w-full rounded border border-input bg-background p-2"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </label>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !recent || confirmation !== "DELETE"}
          onClick={() => handle("delete")}
        >
          Delete my account
        </Button>
      </section>
      <p role="status">{message}</p>
    </>
  );
}
