BEGIN;
-- Old reports have no verified referral record. Keep their origin unknown.
ALTER TABLE director.reports ADD COLUMN IF NOT EXISTS entry_platform text CHECK (entry_platform IN ('mid','sorp2026'));
COMMIT;
