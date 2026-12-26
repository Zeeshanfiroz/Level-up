import { requireUser, workspaceSettings } from "@/server/session";
import { Overview } from "@/features/analytics/overview";

export const metadata = { title: "Today · LevelUp" };
export default async function WorkspacePage() {
  const [settings, user] = await Promise.all([
    workspaceSettings(),
    requireUser(),
  ]);
  return (
    <main className="wrap max-w-6xl space-y-6">
      <Overview userId={user.id} settings={settings} />
    </main>
  );
}
