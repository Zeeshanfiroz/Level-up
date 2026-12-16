import { expect, it } from "vitest";
import { progression } from "@/features/rewards/levels";
it("uses 500 XP boundaries and continues beyond Legend", () => {
  expect(progression(499)).toEqual({
    name: "Rookie",
    level: 1,
    towardNext: 499,
  });
  expect(progression(500)).toEqual({
    name: "Explorer",
    level: 2,
    towardNext: 0,
  });
  expect(progression(3000).name).toBe("Legend");
  expect(progression(3500).name).toBe("Legend 2");
  expect(() => progression(-1)).toThrow();
});
