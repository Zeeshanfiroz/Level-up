import { AccountPreferences } from "@/features/account/preferences";
import { requireUser, workspaceSettings } from "@/server/session";
import { Overview } from "@/features/analytics/overview";

export const metadata = { title: "My workspace · LevelUp" };

export default async function WorkspacePage() {
  const settings = await workspaceSettings();
  const user = await requireUser();
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-8">
      <h1 className="text-3xl font-semibold">My workspace</h1>
      <Overview userId={user.id} settings={settings} />
      <AccountPreferences initial={settings} />
    </main>
  );
}
