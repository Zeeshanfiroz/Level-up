-- Owner-scoped ranges for due cohorts and completion events.
CREATE INDEX "task_userId_dueDate_idx" ON task ("userId","dueDate");
CREATE INDEX "task_userId_completedAt_idx" ON task ("userId","completedAt");
