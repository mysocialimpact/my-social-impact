BEGIN;
ALTER TABLE director.reports ADD COLUMN IF NOT EXISTS report_context jsonb;
ALTER TABLE director.feedback ADD COLUMN IF NOT EXISTS report_stage text,
  ADD COLUMN IF NOT EXISTS report_score smallint CHECK(report_score BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS usefulness boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS upgrade_barrier text;
COMMIT;
