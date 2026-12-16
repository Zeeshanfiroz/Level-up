BEGIN;
CREATE TABLE focus_session (
  id UUID PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON UPDATE CASCADE ON DELETE CASCADE,
  "taskId" UUID REFERENCES task(id) ON UPDATE CASCADE ON DELETE SET NULL,
  subject VARCHAR(80) NOT NULL CHECK (length(trim(subject)) > 0),
  mode TEXT NOT NULL CHECK (mode IN ('pomodoro','custom','stopwatch')),
  status TEXT NOT NULL CHECK (status IN ('running','paused','completed','cancelled')),
  "targetMs" INTEGER,
  "breakMinutes" INTEGER NOT NULL CHECK ("breakMinutes" BETWEEN 0 AND 60),
  "startedAt" TIMESTAMPTZ(3) NOT NULL,
  "runningSince" TIMESTAMPTZ(3),
  "elapsedMs" INTEGER NOT NULL DEFAULT 0 CHECK ("elapsedMs" BETWEEN 0 AND 86400000),
  "endedAt" TIMESTAMPTZ(3),
  note VARCHAR(500) NOT NULL DEFAULT '',
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  CHECK ((mode='stopwatch') = ("targetMs" IS NULL)),
  CHECK ("targetMs" BETWEEN 60000 AND 14400000 AND "elapsedMs" <= "targetMs"),
  CHECK (mode <> 'pomodoro' OR "targetMs"=1500000),
  CHECK ((status='running') = ("runningSince" IS NOT NULL)),
  CHECK ((status IN ('completed','cancelled')) = ("endedAt" IS NOT NULL)),
  CHECK ("endedAt" >= "startedAt"),
  CHECK (status <> 'completed' OR "targetMs" IS NULL OR "elapsedMs"="targetMs")
);
CREATE UNIQUE INDEX focus_session_active_owner ON focus_session ("userId") WHERE "endedAt" IS NULL;
CREATE INDEX "focus_session_userId_endedAt_id_idx" ON focus_session ("userId","endedAt",id);
CREATE INDEX "focus_session_taskId_idx" ON focus_session ("taskId");
COMMIT;
