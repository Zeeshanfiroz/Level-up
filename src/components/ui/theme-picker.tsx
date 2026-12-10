"use client";

import { useLayoutEffect, useRef, useState } from "react";

const storageKey = "levelup:theme";

function normalize(value: string | null) {
  return value === "light" || value === "dark" ? value : "system";
}

export function ThemePicker() {
  const control = useRef<HTMLSelectElement>(null);
  const [message, setMessage] = useState("");

  useLayoutEffect(() => {
    function restore() {
      try {
        const theme = normalize(localStorage.getItem(storageKey));
        document.documentElement.dataset.theme = theme;
        if (control.current) control.current.value = theme;
      } catch {
        if (control.current) {
          control.current.value = normalize(
            document.documentElement.dataset.theme ?? null,
          );
        }
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) restore();
    }
    restore();
    window.addEventListener("pageshow", restore);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
      <label htmlFor="color-theme">Theme</label>
      <select
        ref={control}
        id="color-theme"
        defaultValue="system"
        className="rounded-md border border-input bg-surface px-2 py-1.5 text-foreground"
        onChange={(event) => {
          const theme = normalize(event.currentTarget.value);
          document.documentElement.dataset.theme = theme;
          try {
            localStorage.setItem(storageKey, theme);
            setMessage("");
          } catch {
            setMessage(
              "Theme applied for this visit. Browser storage is unavailable.",
            );
          }
        }}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      {message && <span role="status">{message}</span>}
    </div>
  );
}
