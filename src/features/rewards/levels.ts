const names = [
  "Rookie",
  "Explorer",
  "Warrior",
  "Achiever",
  "Elite",
  "Champion",
  "Legend",
] as const;
export function progression(xp: number) {
  if (!Number.isSafeInteger(xp) || xp < 0) throw new Error("Invalid XP total");
  const tier = Math.floor(xp / 500);
  return {
    level: tier + 1,
    name: names[tier] ?? "Legend " + (tier - names.length + 2),
    towardNext: xp % 500,
  };
}
