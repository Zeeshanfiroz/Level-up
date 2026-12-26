import {
  Commands,
  WorkspaceNavigation,
  Tools,
} from "@/features/account/navigation";
import { Brand } from "@/components/ui/identity";
import { Profile } from "@/features/account/profile";
import { requireUser, workspaceSettings } from "@/server/session";
import Link from "next/link";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, user] = await Promise.all([
    workspaceSettings(),
    requireUser(),
  ]);
  return (
    <div
      className="min-h-dvh bg-background pb-22 text-foreground md:pb-0"
      style={{
        colorScheme:
          settings.theme === "system" ? "light dark" : settings.theme,
      }}
    >
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <aside className="border-b border-line bg-surface">
        <div className="mx-auto flex h-17 max-w-6xl items-center justify-between gap-2 px-5 lg:px-8">
          <Link href="/workspace" className="mr-auto flex md:mr-0">
            <Brand />
          </Link>
          <WorkspaceNavigation />
          <div className="flex items-center gap-3">
            <Commands />
            <Profile name={user.name} settings={settings} />
          </div>
        </div>
      </aside>
      <div id="workspace-content" tabIndex={-1} className="min-w-0">
        {children}
      </div>
      <Tools />
    </div>
  );
}
