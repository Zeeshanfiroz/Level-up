BEGIN;
-- Relax the preset-only check without rewriting any existing goals or schedules.
ALTER TABLE challenge
  ADD CONSTRAINT challenge_valid_duration
  CHECK (days > 0 AND (mode = 'personal' OR days = 30)) NOT VALID;
ALTER TABLE challenge VALIDATE CONSTRAINT challenge_valid_duration;
ALTER TABLE challenge DROP CONSTRAINT challenge_check;
COMMIT;
