import { sessionMarker } from "@/server/account-privacy";
import {
  currentSession,
  requireUser,
  workspaceSettings,
} from "@/server/session";
import { Overview } from "@/features/analytics/overview";

export const metadata = { title: "Today · LevelUp" };
export default async function WorkspacePage() {
  const [settings, user, session] = await Promise.all([
    workspaceSettings(),
    requireUser(),
    currentSession(),
  ]);
  if (!session) return null;
  return (
    <main className="wrap max-w-6xl space-y-6">
      <Overview
        marker={sessionMarker(session.session.id)}
        userId={user.id}
        settings={settings}
      />
    </main>
  );
}
