CREATE TABLE "subtask" (
  "id" UUID PRIMARY KEY,
  "taskId" UUID NOT NULL REFERENCES "task"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "position" INTEGER NOT NULL CHECK ("position" BETWEEN 1 AND 50),
  "title" VARCHAR(120) NOT NULL CHECK (length(trim("title")) > 0),
  "completed" BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE ("taskId", "position")
);
