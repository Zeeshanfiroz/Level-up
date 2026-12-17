import { requireUser, workspaceSettings } from "@/server/session";
import { getDatabase } from "@/server/db";
import { readRewards } from "@/server/rewards";
import { localDay } from "@/features/routines/schedule";
import { RecoveryForm } from "@/features/rewards/recovery";
import { PersonalRewards } from "@/features/rewards/personal-rewards";
export const metadata = { title: "Rewards and streaks · LevelUp" };

export default async function RewardsPage() {
  const user = await requireUser(),
    settings = await workspaceSettings();
  const today = localDay(new Date(), settings.timeZone);
  const rewards = await readRewards(getDatabase(), user.id, today);
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <h1 className="text-3xl font-semibold">Rewards and streaks</h1>
      <section aria-label="Experience">
        <h2 className="text-xl font-semibold">{rewards.xp} XP</h2>
        <p>
          Level {rewards.level} · {rewards.name}
        </p>
        <progress
          aria-label="Progress to next level"
          max="500"
          value={rewards.towardNext}
        />
        <p>{500 - rewards.towardNext} XP to the next level</p>
      </section>
      <section>
        <h2 className="font-semibold">Activity streak</h2>
        <p>
          {rewards.current} active days in your current streak ·{" "}
          {rewards.longest} personal best
        </p>
      </section>
      <details>
        <summary className="cursor-pointer font-semibold">
          Recovery days
        </summary>
        <p className="my-2 text-sm text-muted">
          A recovery day bridges a break in a streak. Only days with earned XP
          count toward its length.
        </p>
        <RecoveryForm today={today} />
        {rewards.recoveryDays.length > 0 && (
          <p className="mt-2">
            Recent recovery days ·{" "}
            {rewards.recoveryDays
              .map((item) => item.day.toISOString().slice(0, 10))
              .join(", ")}
          </p>
        )}
      </details>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Quests</h2>
        <p>
          Daily · Complete one activity ·{" "}
          {Math.min(1, rewards.dailyCompletions)}/1
        </p>
        <p>
          Weekly · Complete five activities ·{" "}
          {Math.min(5, rewards.weeklyCompletions)}/5
        </p>
        <p className="text-sm text-muted">
          The week starts on Monday in {settings.timeZone}. Best day:{" "}
          {rewards.bestDayXp} XP.
        </p>
      </section>
      <PersonalRewards xp={rewards.xp} items={rewards.personalRewards} />
      <section>
        <h2 className="text-xl font-semibold">Achievements</h2>
        {rewards.achievements.length ? (
          <ul>
            {rewards.achievements.map((item) => (
              <li key={item.key}>
                {item.key === "first_focus"
                  ? "First focus session"
                  : "First completion"}{" "}
                · {localDay(item.earnedAt, settings.timeZone)}
              </li>
            ))}
          </ul>
        ) : (
          <p>
            Complete a task or meet a habit target to earn your first
            achievement.
          </p>
        )}
      </section>
      <section>
        <h2 className="text-xl font-semibold">Recent XP history</h2>
        {rewards.history.length ? (
          <ol className="divide-y divide-line">
            {rewards.history.map((item) => (
              <li
                key={item.source + ":" + item.sequence}
                className="flex flex-wrap justify-between gap-2 py-2"
              >
                <span>
                  {item.day.toISOString().slice(0, 10)} ·{" "}
                  {item.source.startsWith("task/")
                    ? "Task"
                    : item.source.startsWith("focus/")
                      ? "Focus"
                      : "Routine"}{" "}
                  {item.points > 0 ? "completion" : "reversal"}
                </span>
                <strong>
                  {item.points > 0 ? "+" : ""}
                  {item.points} XP
                </strong>
              </li>
            ))}
          </ol>
        ) : (
          <p>Your first completion will appear here.</p>
        )}
      </section>
    </main>
  );
}
