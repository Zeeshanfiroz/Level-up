BEGIN;
CREATE TABLE reward_entry (
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  source TEXT NOT NULL, sequence INTEGER NOT NULL CHECK (sequence > 0),
  day DATE NOT NULL, points INTEGER NOT NULL CHECK (points <> 0),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("userId",source,sequence)
);
CREATE INDEX "reward_entry_userId_day_idx" ON reward_entry ("userId",day);
CREATE TABLE earned_achievement (
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  key TEXT NOT NULL, "earnedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("userId",key)
);
CREATE TABLE recovery_day (
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  day DATE NOT NULL, PRIMARY KEY("userId",day)
);

-- Callers already hold the source row lock. Each source has one outstanding
-- award at most. A reversal uses the date and amount of the award it reverses.
CREATE FUNCTION reconcile_levelup_reward(owner_id TEXT, event_key TEXT, event_day DATE, award INTEGER, earned BOOLEAN)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE previous reward_entry%ROWTYPE;
BEGIN
  SELECT * INTO previous FROM reward_entry WHERE "userId"=owner_id AND source=event_key ORDER BY sequence DESC LIMIT 1;
  IF earned = COALESCE(previous.points > 0, false) THEN RETURN; END IF;
  INSERT INTO reward_entry ("userId",source,sequence,day,points) VALUES
    (owner_id,event_key,COALESCE(previous.sequence,0)+1,
     CASE WHEN earned THEN event_day ELSE previous.day END,
     CASE WHEN earned THEN award ELSE -previous.points END);
  IF earned THEN
    INSERT INTO earned_achievement ("userId",key) VALUES (owner_id,'first_completion')
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

CREATE FUNCTION levelup_task_reward() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE zone_name TEXT; event_day DATE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD."completedAt" IS NOT NULL AND EXISTS(SELECT 1 FROM "user" WHERE id=OLD."userId") THEN
      PERFORM reconcile_levelup_reward(OLD."userId",'task/'||OLD.id,NULL,10,false);
    END IF;
    RETURN OLD;
  END IF;
  IF TG_OP='INSERT' AND NEW."completedAt" IS NULL THEN RETURN NEW; END IF;
  SELECT "timeZone" INTO zone_name FROM user_settings WHERE "userId"=NEW."userId";
  event_day:=((NEW."completedAt" AT TIME ZONE 'UTC') AT TIME ZONE COALESCE(zone_name,'UTC'))::date;
  PERFORM reconcile_levelup_reward(NEW."userId",'task/'||NEW.id,event_day,10,NEW."completedAt" IS NOT NULL);
  RETURN NEW;
END $$;
CREATE TRIGGER task_reward AFTER INSERT OR UPDATE OF "completedAt" OR DELETE ON task
FOR EACH ROW EXECUTE FUNCTION levelup_task_reward();

CREATE FUNCTION levelup_routine_reward() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE owner_id TEXT; target_amount INTEGER; event_key TEXT;
BEGIN
  IF TG_OP='DELETE' THEN
    event_key:='routine/'||OLD."routineId"||'/'||to_char(OLD.day,'YYYY-MM-DD');
    SELECT e."userId" INTO owner_id FROM reward_entry e JOIN "user" u ON u.id=e."userId"
      WHERE e.source=event_key LIMIT 1;
    IF owner_id IS NOT NULL THEN PERFORM reconcile_levelup_reward(owner_id,event_key,OLD.day,10,false); END IF;
    RETURN OLD;
  END IF;
  SELECT r."userId",p.target INTO STRICT owner_id,target_amount FROM routine r JOIN routine_plan p
    ON p."routineId"=r.id WHERE r.id=NEW."routineId" AND p."effectiveFrom"=NEW."planFrom";
  event_key:='routine/'||NEW."routineId"||'/'||to_char(NEW.day,'YYYY-MM-DD');
  PERFORM reconcile_levelup_reward(owner_id,event_key,NEW.day,10,NEW.disposition='recorded' AND NEW.amount>=target_amount);
  RETURN NEW;
END $$;
CREATE TRIGGER routine_reward AFTER INSERT OR UPDATE OF amount,disposition OR DELETE ON routine_entry
FOR EACH ROW EXECUTE FUNCTION levelup_routine_reward();

-- Existing completed records get the same opening award as newly completed records.
INSERT INTO reward_entry ("userId",source,sequence,day,points)
SELECT t."userId",'task/'||t.id,1,((t."completedAt" AT TIME ZONE 'UTC') AT TIME ZONE COALESCE(s."timeZone",'UTC'))::date,10
FROM task t LEFT JOIN user_settings s ON s."userId"=t."userId" WHERE t."completedAt" IS NOT NULL
UNION ALL
SELECT r."userId",'routine/'||e."routineId"||'/'||to_char(e.day,'YYYY-MM-DD'),1,e.day,10
FROM routine_entry e JOIN routine r ON r.id=e."routineId"
JOIN routine_plan p ON p."routineId"=e."routineId" AND p."effectiveFrom"=e."planFrom"
WHERE e.disposition='recorded' AND e.amount>=p.target;
INSERT INTO earned_achievement ("userId",key)
SELECT DISTINCT "userId",'first_completion' FROM reward_entry;
COMMIT;
