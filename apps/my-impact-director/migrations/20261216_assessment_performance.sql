BEGIN;
ALTER TABLE director.report_ai_costs
  ADD COLUMN IF NOT EXISTS cached_input_tokens integer,
  ADD COLUMN IF NOT EXISTS duration_ms integer,
  ADD COLUMN IF NOT EXISTS preparation_ms integer,
  ADD COLUMN IF NOT EXISTS queue_ms integer,
  ADD COLUMN IF NOT EXISTS reasoning_effort text,
  ADD COLUMN IF NOT EXISTS error_code text;
ALTER TABLE director.paid_perspectives
  ADD COLUMN IF NOT EXISTS methodology_version text;
COMMIT;
