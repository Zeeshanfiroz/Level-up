BEGIN;
CREATE TABLE challenge (
  "goalId" UUID PRIMARY KEY REFERENCES goal(id) ON DELETE CASCADE ON UPDATE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('personal','job_ready')),
  days INTEGER NOT NULL CHECK (days IN (30,60,90) AND (mode='personal' OR days=30)),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
CREATE TABLE schedule_version (
  "goalId" UUID NOT NULL REFERENCES challenge("goalId") ON DELETE CASCADE ON UPDATE CASCADE,
  revision INTEGER NOT NULL CHECK (revision > 0),
  slots JSONB NOT NULL CHECK (jsonb_typeof(slots)='array' AND jsonb_array_length(slots)<=16),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("goalId",revision)
);
CREATE TABLE practice_entry (
  id UUID PRIMARY KEY,
  "goalId" UUID NOT NULL REFERENCES challenge("goalId") ON DELETE CASCADE ON UPDATE CASCADE,
  day DATE NOT NULL,
  title VARCHAR(120) NOT NULL CHECK (length(trim(title)) > 0),
  details JSONB NOT NULL CHECK (jsonb_typeof(details)='object' AND details->>'kind' IS NOT NULL AND details->>'kind' IN ('dsa','speaking','core','project','aptitude','assessment','interview','application')),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
CREATE INDEX "practice_entry_goalId_day_createdAt_id_idx" ON practice_entry ("goalId", day, "createdAt",id);
COMMIT;
