import { Button } from "@/components/ui/button";
import Link from "next/link";
import { AccountPreferences } from "@/features/account/preferences";
import { signOut } from "@/features/account/session-actions";
import { readSettings } from "@/server/account-settings";
import { getDatabase } from "@/server/db";
import { requireUser } from "@/server/session";

export default async function WorkspacePage() {
  const user = await requireUser();
  const settings = await readSettings(getDatabase(), user.id);
  return (
    <main className="mx-auto min-h-dvh max-w-4xl space-y-8 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h1 className="text-3xl font-semibold">My workspace</h1>
        <form action={signOut}>
          <Button variant="outline" type="submit">
            Sign out
          </Button>
        </form>
      </header>
      <nav aria-label="Workspace tools">
        <Link
          className="font-semibold text-primary underline"
          href="/workspace/tasks"
        >
          My tasks
        </Link>
      </nav>
      <AccountPreferences initial={settings} />
    </main>
  );
}
