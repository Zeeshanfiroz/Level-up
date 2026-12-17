import Link from "next/link";
import { workspaceSettings } from "@/server/session";
import { localDay } from "@/features/routines/schedule";
import { ChallengeBuilder } from "@/features/challenges/builder";

export const metadata = { title: "Build a plan · LevelUp" };

export default async function ChallengesPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const settings = await workspaceSettings();
  const personal = (await searchParams).mode === "personal";
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-8">
      <Link href="/workspace/goals" className="text-primary underline">
        Back to goals
      </Link>
      <h1 className="text-3xl font-semibold">
        {personal ? "Create a personal plan" : "Choose a starting point"}
      </h1>
      <p>
        Choose your own dates or number of days. Add milestones for the results
        you want and tasks for the steps along the way.
      </p>
      <ChallengeBuilder
        key={personal ? "personal" : "templates"}
        personal={personal}
        today={localDay(new Date(), settings.timeZone)}
        budget={settings.dailyMinutes}
      />
    </main>
  );
}
