import { Commands, WorkspaceNavigation } from "@/features/account/navigation";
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
      className="min-h-dvh bg-background text-foreground lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]"
      style={{ colorScheme: theme === "system" ? "light dark" : theme }}
    >
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <aside className="min-w-0 space-y-3 border-b border-line bg-surface px-4 py-3 lg:space-y-5 lg:border-r lg:border-b-0 lg:p-5">
        <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch lg:gap-5">
          <span className="mr-auto text-xl font-bold">
            LevelUp<span className="text-primary">.</span>
          </span>
          <Commands />
          <form action={signOut} className="lg:hidden">
            <Button variant="outline" size="sm" type="submit">
              Sign out
            </Button>
          </form>
        </div>
        <WorkspaceNavigation />
        <form action={signOut} className="hidden lg:block">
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
