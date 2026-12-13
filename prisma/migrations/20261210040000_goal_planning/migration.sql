BEGIN;
CREATE TABLE "goal" (
  "id" UUID PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "title" VARCHAR(120) NOT NULL CHECK (length(trim("title")) > 0),
  "start" DATE NOT NULL,
  "deadline" DATE NOT NULL CHECK ("deadline" >= "start"),
  "dailyMinutes" INTEGER CHECK ("dailyMinutes" BETWEEN 1 AND 1440),
  "weeklyMinutes" INTEGER CHECK ("weeklyMinutes" BETWEEN 1 AND 10080),
  UNIQUE ("id","userId")
);
CREATE INDEX "goal_userId_deadline_id_idx" ON "goal"("userId","deadline","id");
CREATE TABLE "milestone" (
  "id" UUID PRIMARY KEY,
  "goalId" UUID NOT NULL REFERENCES "goal"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "title" VARCHAR(120) NOT NULL CHECK (length(trim("title")) > 0),
  "due" DATE NOT NULL,
  "completed" BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX "milestone_goalId_due_id_idx" ON "milestone"("goalId","due","id");
ALTER TABLE "task" ADD COLUMN "goalId" UUID,
  ADD FOREIGN KEY ("goalId","userId") REFERENCES "goal"("id","userId");
ALTER TABLE "routine" ADD COLUMN "goalId" UUID,
  ADD FOREIGN KEY ("goalId","userId") REFERENCES "goal"("id","userId");
CREATE INDEX "task_goalId_userId_idx" ON "task"("goalId","userId");
CREATE INDEX "routine_goalId_userId_idx" ON "routine"("goalId","userId");
CREATE TABLE "time_block" (
  "id" UUID PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "goalId" UUID,
  "title" VARCHAR(120) NOT NULL CHECK (length(trim("title")) > 0),
  "start" TIMESTAMPTZ(3) NOT NULL,
  "end" TIMESTAMPTZ(3) NOT NULL CHECK ("end" > "start"),
  "revision" INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY ("goalId","userId") REFERENCES "goal"("id","userId")
);
CREATE INDEX "time_block_userId_start_idx" ON "time_block"("userId","start");
CREATE INDEX "time_block_goalId_userId_idx" ON "time_block"("goalId","userId");
COMMIT;
