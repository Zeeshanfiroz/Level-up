BEGIN;
ALTER TABLE goal
  ALTER COLUMN deadline DROP NOT NULL,
  ADD COLUMN description VARCHAR(2000) NOT NULL DEFAULT '',
  ADD COLUMN priority "TaskPriority" NOT NULL DEFAULT 'normal',
  ADD COLUMN state TEXT NOT NULL DEFAULT 'active' CHECK (state IN ('draft','active','paused','completed','cancelled','archived')),
  ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0);

CREATE TABLE goal_version (
  "goalId" UUID NOT NULL REFERENCES goal(id) ON UPDATE CASCADE ON DELETE CASCADE,
  revision INTEGER NOT NULL,
  snapshot JSONB NOT NULL,
  "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("goalId",revision)
);
INSERT INTO goal_version ("goalId",revision,snapshot)
SELECT id,revision,to_jsonb(g) - 'userId' FROM goal g;
CREATE FUNCTION record_goal_version() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' THEN NEW.revision:=OLD.revision+1; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER goal_revision BEFORE UPDATE ON goal FOR EACH ROW EXECUTE FUNCTION record_goal_version();
CREATE FUNCTION snapshot_goal() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO goal_version ("goalId",revision,snapshot) VALUES (NEW.id,NEW.revision,to_jsonb(NEW) - 'userId');
  RETURN NEW;
END $$;
CREATE TRIGGER goal_history AFTER INSERT OR UPDATE ON goal FOR EACH ROW EXECUTE FUNCTION snapshot_goal();

CREATE TABLE goal_measure (
  id UUID PRIMARY KEY,
  "goalId" UUID NOT NULL REFERENCES goal(id) ON UPDATE CASCADE ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL CHECK (length(trim(name)) > 0),
  unit VARCHAR(32) NOT NULL CHECK (length(trim(unit)) > 0),
  target DOUBLE PRECISION NOT NULL CHECK (target > 0 AND target <= 1000000000)
);
CREATE INDEX "goal_measure_goalId_idx" ON goal_measure ("goalId");
CREATE TABLE measure_entry (
  id UUID PRIMARY KEY,
  "measureId" UUID NOT NULL REFERENCES goal_measure(id) ON UPDATE CASCADE ON DELETE CASCADE,
  day DATE NOT NULL,
  value DOUBLE PRECISION NOT NULL CHECK (value BETWEEN -1000000000 AND 1000000000),
  target DOUBLE PRECISION NOT NULL CHECK (target > 0 AND target <= 1000000000),
  "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX "measure_entry_measureId_day_recordedAt_idx" ON measure_entry ("measureId",day,"recordedAt");

ALTER TABLE focus_session ADD COLUMN "goalId" UUID,
  ADD FOREIGN KEY ("goalId","userId") REFERENCES goal(id,"userId");
UPDATE focus_session f SET "goalId"=t."goalId" FROM task t
WHERE f."taskId"=t.id AND t."userId"=f."userId" AND f."endedAt" IS NULL;
CREATE INDEX "focus_session_userId_goalId_endedAt_idx" ON focus_session ("userId","goalId","endedAt");
COMMIT;
