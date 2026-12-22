BEGIN;
ALTER TABLE director.assessment_orders ADD COLUMN IF NOT EXISTS bundle boolean NOT NULL DEFAULT false;
-- A digital upgrade fully covered by captured receipts settles without a new Stripe charge.
ALTER TABLE director.assessment_orders DROP CONSTRAINT IF EXISTS assessment_orders_check8;
ALTER TABLE director.assessment_orders DROP CONSTRAINT IF EXISTS assessment_orders_paid_evidence;
ALTER TABLE director.assessment_orders ADD CONSTRAINT assessment_orders_paid_evidence CHECK (
 state<>'paid' OR stripe_intent_id IS NOT NULL OR
 (bundle AND tier IN ('advanced','ultimate') AND amount_pence=0 AND credit_pence=list_pence AND credit_pence>0 AND discount_pence=0)
);
CREATE UNIQUE INDEX IF NOT EXISTS assessment_orders_open_bundle ON director.assessment_orders(owner_id,report_id,stripe_account,livemode)
 WHERE bundle AND state IN ('creating','open');
-- A premium result belongs to the purchase, not the shareable free review.
-- Deleting the source document also deletes its private analysis and checkpoint.
CREATE TABLE IF NOT EXISTS director.paid_perspectives (
 order_id uuid NOT NULL REFERENCES director.assessment_orders(id) ON DELETE CASCADE,
 report_id uuid NOT NULL REFERENCES director.reports(id) ON DELETE CASCADE,
 framework text NOT NULL CHECK (framework IN ('claims','excellence','report')),
 attempts integer NOT NULL DEFAULT 0,
 generation integer NOT NULL DEFAULT 0,
 next_attempt_at timestamptz NOT NULL DEFAULT now(),
 sections jsonb NOT NULL DEFAULT '[]',
 result jsonb,
 model text,
 requested_model text,
 last_error text,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(order_id,framework)
);
ALTER TABLE director.paid_perspectives ADD COLUMN IF NOT EXISTS reused_order_id uuid REFERENCES director.assessment_orders(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS paid_perspectives_pending ON director.paid_perspectives(next_attempt_at) WHERE result IS NULL;
ALTER TABLE director.report_ai_costs
 ADD COLUMN IF NOT EXISTS perspective text,
 ADD COLUMN IF NOT EXISTS model text,
 ADD COLUMN IF NOT EXISTS input_tokens integer,
 ADD COLUMN IF NOT EXISTS output_tokens integer;
REVOKE ALL ON director.paid_perspectives FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
   GRANT SELECT,INSERT,UPDATE ON director.paid_perspectives TO mid_production_runtime;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_validation_runtime') THEN
   GRANT SELECT,INSERT,UPDATE ON director.paid_perspectives TO mid_validation_runtime;
 END IF;
END $$;
COMMIT;
