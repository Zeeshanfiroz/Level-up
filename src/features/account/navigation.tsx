"use client";
import { Icon } from "@/components/ui/identity";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const destinations = [
  { href: "/workspace", label: "Overview" },
  { href: "/workspace/tasks", label: "My tasks" },
  { href: "/workspace/routines", label: "Habits and recurring tasks" },
  { href: "/workspace/goals", label: "Goals" },
  { href: "/workspace/calendar", label: "Calendar" },
  { href: "/workspace/roadmap", label: "Roadmap" },
  { href: "/workspace/focus", label: "Focus timer" },
  { href: "/workspace/rewards", label: "Rewards and streaks" },
  { href: "/workspace/analytics", label: "Analytics" },
  { href: "/workspace/privacy", label: "Data and privacy" },
];
const commands = [
  { href: "/workspace#quick-add", label: "Add a task for today" },
  ...destinations,
  { href: "/workspace/coach", label: "AI Coach" },
  { href: "/workspace/planner", label: "Planner" },
  {
    href: "/workspace/goals/challenges?mode=personal",
    label: "Create a personal plan",
  },
  { href: "/workspace/goals/challenges", label: "Explore optional challenges" },
  { href: "#profile", label: "Planning preferences" },
];

export function WorkspaceNavigation() {
  const path = usePathname();
  const active =
    path === "/workspace" || path === "/workspace/focus"
      ? "today"
      : path === "/workspace/coach"
        ? "coach"
        : ["/workspace/analytics", "/workspace/rewards"].includes(path)
          ? "progress"
          : "planner";
  return (
    <nav
      aria-label="Main sections"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-around gap-1 border-t border-line bg-surface px-2 py-2 pb-[max(.5rem,env(safe-area-inset-bottom))] md:static md:border-0 md:p-0"
    >
      {(
        [
          ["today", "Today", "/workspace"],
          ["planner", "Planner", "/workspace/planner"],
          ["coach", "AI Coach", "/workspace/coach"],
          ["progress", "Progress", "/workspace/analytics"],
        ] as const
      ).map(([icon, label, url]) => (
        <Link
          key={url}
          href={url}
          aria-current={active === icon ? "page" : undefined}
          className="flex min-w-[21%] flex-col items-center gap-1 rounded-xl px-2 py-2 text-xs font-semibold text-muted hover:bg-background aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground md:min-w-0 md:flex-row md:gap-2 md:px-2 lg:px-4 md:py-2.5 md:text-sm"
        >
          <Icon name={icon} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Tools() {
  const path = usePathname();
  return (
    <nav
      aria-label="Workspace tools"
      className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-5 gap-y-3 border-t border-line p-6 text-xs text-muted"
    >
      {destinations
        .filter(
          (d) =>
            !d.href.endsWith("privacy") &&
            !(d.href.endsWith("focus") && path === "/workspace"),
        )
        .map((d) => (
          <Link
            key={d.href}
            className="hover:text-primary hover:underline aria-[current=page]:font-bold"
            aria-current={path === d.href ? "page" : undefined}
            href={d.href}
            prefetch={false}
          >
            {d.label}
          </Link>
        ))}
    </nav>
  );
}

export function Commands() {
  const router = useRouter();
  const modal = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const results = commands.filter((c) =>
    c.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const active = results[index];
  const open = useCallback(() => {
    const dialog = modal.current;
    if (!dialog || dialog.open) return;
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setQuery("");
    setIndex(0);
    dialog.showModal();
    input.current?.focus();
  }, []);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.altKey ||
        e.shiftKey ||
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== "k"
      )
        return;
      e.preventDefault();
      if (modal.current?.open) modal.current.close();
      else open();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [open]);
  function go(href: string) {
    previousFocus.current = null;
    modal.current?.close();
    if (href === "#profile") {
      document.getElementById("profile")?.click();
      return;
    }
    const [base, hash] = href.split("#");
    if (hash && base === window.location.pathname) {
      document.getElementById(hash)?.focus();
      return;
    }
    router.push(href);
  }
  function highlight(i: number) {
    setIndex(i);
    document
      .getElementById("command-" + i)
      ?.scrollIntoView({ block: "nearest" });
  }
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+k Meta+k"
        className="lg:w-full lg:justify-between"
        onClick={open}
      >
        <Icon name="search" size={17} />
        <span className="sr-only">Commands</span>
        <kbd
          aria-hidden="true"
          className="ml-2 hidden text-xs text-muted lg:inline"
        >
          Ctrl K
        </kbd>
      </Button>
      <dialog
        ref={modal}
        aria-labelledby="commands-title"
        onClose={() => previousFocus.current?.focus()}
        className="m-auto max-h-[85dvh] w-[min(30rem,92vw)] space-y-3 rounded-2xl border border-line bg-surface p-4 text-foreground shadow-lg backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold" id="commands-title">
            Workspace commands
          </h2>
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => modal.current?.close()}
          >
            Close
          </Button>
        </div>
        <input
          ref={input}
          role="combobox"
          aria-label="Search commands"
          aria-expanded="true"
          aria-controls="commands-list"
          aria-autocomplete="list"
          aria-activedescendant={active ? "command-" + index : undefined}
          className="w-full rounded-lg border border-input bg-surface p-3"
          placeholder="Find a page or action"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
            modal.current?.querySelector("ul")?.scrollTo(0, 0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              highlight(
                (index + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
                  results.length,
              );
            } else if (e.key === "Enter" && active) {
              e.preventDefault();
              go(active.href);
            }
          }}
        />
        <ul
          id="commands-list"
          role="listbox"
          aria-label="Matching commands"
          className="max-h-[42dvh] space-y-1 overflow-y-auto"
        >
          {results.map((c, i) => (
            <li
              key={c.href}
              id={"command-" + i}
              role="option"
              aria-selected={i === index}
              className="cursor-pointer rounded-lg px-3 py-2.5 aria-selected:bg-accent aria-selected:font-semibold aria-selected:text-accent-foreground"
              onClick={() => go(c.href)}
            >
              {c.label}
            </li>
          ))}
        </ul>
        {!results.length && (
          <p role="status">No match. Try a different word.</p>
        )}
        <p className="text-xs text-muted">
          Ctrl or ⌘ + K to toggle · ↑ ↓ to choose · Enter to open · Esc to close
        </p>
      </dialog>
    </>
  );
}
