import Link from "next/link";
import { workspaceSettings } from "@/server/session";
import { localDay } from "@/features/routines/schedule";
import { ChallengeBuilder } from "@/features/challenges/builder";

export const metadata = { title: "Choose a challenge · LevelUp" };

export default async function ChallengesPage() {
  const settings = await workspaceSettings();
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <Link href="/workspace/goals" className="text-primary underline">
        Back to goals
      </Link>
      <h1 className="text-3xl font-semibold">Choose a challenge</h1>
      <p>
        Start with a personal goal for 30, 60 or 90 days, or choose an optional
        template. You can edit any milestone and decide which times to book.
      </p>
      <ChallengeBuilder
        today={localDay(new Date(), settings.timeZone)}
        budget={settings.dailyMinutes}
      />
    </main>
  );
}
