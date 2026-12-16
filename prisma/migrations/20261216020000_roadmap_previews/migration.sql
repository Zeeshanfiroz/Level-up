BEGIN;
ALTER TABLE user_settings
  ADD COLUMN availability JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(availability)='array' AND jsonb_array_length(availability)<=28),
  ADD COLUMN "availabilityRevision" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE task ADD CONSTRAINT "task_id_userId_key" UNIQUE(id,"userId");
CREATE TABLE task_dependency (
  "userId" TEXT NOT NULL,
  "taskId" UUID NOT NULL,
  "prerequisiteId" UUID NOT NULL,
  PRIMARY KEY ("taskId","prerequisiteId"),
  CHECK ("taskId"<>"prerequisiteId"),
  FOREIGN KEY ("taskId","userId") REFERENCES task(id,"userId") ON DELETE CASCADE,
  FOREIGN KEY ("prerequisiteId","userId") REFERENCES task(id,"userId") ON DELETE CASCADE
);
CREATE INDEX "task_dependency_prerequisiteId_userId_idx" ON task_dependency ("prerequisiteId","userId");
ALTER TABLE time_block ADD COLUMN "taskId" UUID REFERENCES task(id) ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "time_block_taskId_idx" ON time_block ("taskId");
CREATE TABLE plan_version (
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON UPDATE CASCADE ON DELETE CASCADE,
  version INTEGER NOT NULL CHECK (version > 0),
  status TEXT NOT NULL CHECK(status IN ('draft','approved','discarded')),
  start DATE NOT NULL,
  items JSONB NOT NULL CHECK (jsonb_typeof(items)='array' AND jsonb_array_length(items)<=100),
  "contextHash" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
  PRIMARY KEY ("userId",version)
);
COMMIT;
