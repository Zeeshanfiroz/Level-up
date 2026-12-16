import Link from "next/link";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/account/session-actions";
import { workspaceSettings } from "@/server/session";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = await workspaceSettings();
  return (
    <div
      className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[15rem_1fr]"
      style={{ colorScheme: theme === "system" ? "light dark" : theme }}
    >
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <aside className="space-y-4 border-b border-line bg-surface p-4 lg:border-r lg:border-b-0 lg:p-6">
        <span className="text-xl font-bold">
          LevelUp<span className="text-primary">.</span>
        </span>
        <nav
          aria-label="Workspace tools"
          className="flex flex-wrap items-center gap-4 lg:flex-col lg:items-start"
        >
          <Link href="/workspace" className="font-medium text-primary">
            Overview
          </Link>
          <Link href="/workspace/tasks" className="font-medium text-primary">
            My tasks
          </Link>
          <Link href="/workspace/routines" className="font-medium text-primary">
            Habits and recurring tasks
          </Link>
          <Link href="/workspace/goals" className="font-medium text-primary">
            Goals
          </Link>
          <Link href="/workspace/calendar" className="font-medium text-primary">
            Calendar
          </Link>
          <Link href="/workspace/roadmap" className="font-medium text-primary">
            Roadmap
          </Link>
          <Link href="/workspace/focus" className="font-medium text-primary">
            Focus timer
          </Link>
          <Link href="/workspace/rewards" className="font-medium text-primary">
            Rewards and streaks
          </Link>
          <Link
            href="/workspace/analytics"
            className="font-medium text-primary"
          >
            Analytics
          </Link>
        </nav>
        <form action={signOut}>
          <Button variant="outline" size="sm" type="submit">
            Sign out
          </Button>
        </form>
      </aside>
      <div id="workspace-content" tabIndex={-1} className="min-w-0">
        {children}
      </div>
    </div>
  );
}
