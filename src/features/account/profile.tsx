"use client";
import { clearDrafts } from "@/features/daily/storage";
import { useRef } from "react";
import Link from "next/link";
import type { AccountSettings } from "./settings";
import { AccountPreferences } from "./preferences";
import { signOut } from "./session-actions";
import { Button } from "@/components/ui/button";

export function Profile({
  settings,
  name,
}: {
  settings: AccountSettings;
  name: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        id="profile"
        type="button"
        aria-label="Profile and settings"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="grid size-10 place-items-center rounded-full bg-accent text-sm font-bold text-accent-foreground"
      >
        {name.slice(0, 1).toUpperCase() || "U"}
      </button>
      <dialog
        ref={dialog}
        className="m-auto max-h-[90dvh] w-[min(94vw,27rem)] space-y-5 rounded-3xl bg-surface p-6 text-foreground backdrop:bg-black/40"
        aria-label="Profile menu"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="min-w-0 truncate text-lg font-semibold">{name}</h2>
          <Button
            size="sm"
            variant="outline"
            onClick={() => dialog.current?.close()}
          >
            Close
          </Button>
        </div>
        <AccountPreferences initial={settings} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <Link
            className="text-primary underline"
            href="/workspace/privacy"
            onClick={() => dialog.current?.close()}
          >
            Data and privacy
          </Link>
          <form action={signOut} onSubmit={clearDrafts}>
            <Button variant="outline">Sign out</Button>
          </form>
        </div>
      </dialog>
    </>
  );
}
