BEGIN;
CREATE TABLE personal_reward (
  id UUID PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 120),
  threshold INTEGER NOT NULL CHECK (threshold BETWEEN 1 AND 1000000),
  "claimedAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
CREATE INDEX "personal_reward_userId_threshold_idx" ON personal_reward ("userId", threshold);
CREATE INDEX reward_entry_source_idx ON reward_entry (source);
CREATE INDEX "reward_entry_userId_createdAt_idx" ON reward_entry ("userId", "createdAt");
COMMIT;
