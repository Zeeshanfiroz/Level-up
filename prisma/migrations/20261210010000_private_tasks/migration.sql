BEGIN;
CREATE TYPE "TaskPriority" AS ENUM ('low', 'normal', 'high');

CREATE TABLE "task" (
    "id" UUID PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "title" VARCHAR(120) NOT NULL CHECK (length(trim("title")) > 0),
    "priority" "TaskPriority" NOT NULL DEFAULT 'normal',
    "category" VARCHAR(48),
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[] CHECK (cardinality("tags") <= 10),
    "dueDate" DATE,
    "estimateMinutes" INTEGER CHECK ("estimateMinutes" BETWEEN 1 AND 1440),
    "completedAt" TIMESTAMP(3),
    "guestId" VARCHAR(128),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "task_userId_guestId_key" UNIQUE ("userId", "guestId")
);
CREATE INDEX "task_userId_createdAt_id_idx" ON "task" ("userId", "createdAt", "id");
COMMIT;
