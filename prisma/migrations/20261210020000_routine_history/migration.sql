BEGIN;
CREATE TABLE "routine" (
  "id" UUID PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "timeZone" TEXT NOT NULL,
  "revision" INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX "routine_userId_id_idx" ON "routine"("userId","id");
CREATE TABLE "routine_plan" (
  "routineId" UUID NOT NULL REFERENCES "routine"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "effectiveFrom" DATE NOT NULL,
  "until" DATE CHECK ("until" > "effectiveFrom"),
  "title" VARCHAR(120) NOT NULL CHECK (length(trim("title")) > 0),
  "kind" TEXT NOT NULL CHECK ("kind" IN ('task','habit')),
  "unit" TEXT NOT NULL CHECK ("unit" IN ('completion','quantity','minutes')),
  "target" INTEGER NOT NULL CHECK ("target" BETWEEN 1 AND 100000),
  "paused" BOOLEAN NOT NULL DEFAULT false,
  "anchor" DATE NOT NULL,
  "frequency" TEXT NOT NULL CHECK ("frequency" IN ('daily','weekly','monthly')),
  "interval" INTEGER NOT NULL CHECK ("interval" BETWEEN 1 AND 365),
  "weekdays" INTEGER[] NOT NULL CHECK (cardinality("weekdays") BETWEEN 1 AND 7 AND "weekdays" <@ ARRAY[0,1,2,3,4,5,6]),
  PRIMARY KEY ("routineId","effectiveFrom"),
  CHECK ("unit" <> 'completion' OR "target" = 1),
  CHECK ("kind" <> 'task' OR "unit" = 'completion')
);
CREATE UNIQUE INDEX "routine_one_latest_plan" ON "routine_plan"("routineId") WHERE "until" IS NULL;
CREATE TABLE "routine_entry" (
  "routineId" UUID NOT NULL,
  "day" DATE NOT NULL,
  "planFrom" DATE NOT NULL,
  "amount" INTEGER NOT NULL CHECK ("amount" BETWEEN 0 AND 100000),
  "disposition" TEXT NOT NULL CHECK ("disposition" IN ('recorded','skipped','cancelled')),
  "updatedAt" TIMESTAMP(3) NOT NULL,
  PRIMARY KEY ("routineId","day"),
  FOREIGN KEY ("routineId","planFrom") REFERENCES "routine_plan"("routineId","effectiveFrom") ON DELETE CASCADE ON UPDATE CASCADE,
  CHECK ("day" >= "planFrom"),
  CHECK ("disposition" = 'recorded' OR "amount" = 0)
);
CREATE INDEX "routine_entry_routineId_planFrom_idx" ON "routine_entry"("routineId","planFrom");
COMMIT;
