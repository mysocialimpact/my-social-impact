BEGIN;
ALTER TABLE director.paid_perspectives
  ADD COLUMN IF NOT EXISTS visual_evidence jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE director.report_ai_costs
  ADD COLUMN IF NOT EXISTS stage text,
  ADD COLUMN IF NOT EXISTS response_id text,
  ADD COLUMN IF NOT EXISTS reasoning_tokens integer,
  ADD COLUMN IF NOT EXISTS work_items text[],
  ADD COLUMN IF NOT EXISTS retry_reason text,
  ADD COLUMN IF NOT EXISTS validation_issues text[];
COMMIT;
