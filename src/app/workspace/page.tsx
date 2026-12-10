import { AccountPreferences } from "@/features/account/preferences";
import { workspaceSettings } from "@/server/session";

export default async function WorkspacePage() {
  const settings = await workspaceSettings();
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-6 py-8">
      <h1 className="text-3xl font-semibold">My workspace</h1>
      <AccountPreferences initial={settings} />
    </main>
  );
}
