BEGIN;
CREATE TABLE coach_usage (
  "userId" text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE ON UPDATE CASCADE,
  day date NOT NULL,
  requests integer NOT NULL CHECK (requests > 0)
);
ALTER TABLE plan_version ADD COLUMN "breakMinutes" integer NOT NULL DEFAULT 0 CHECK ("breakMinutes" BETWEEN 0 AND 60);
COMMIT;
