BEGIN;
ALTER TABLE director.assessment_orders
  ADD COLUMN IF NOT EXISTS livemode boolean NOT NULL DEFAULT false,
  ALTER COLUMN stripe_price_id DROP NOT NULL,
  ALTER COLUMN stripe_product_id DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS assessment_orders_open_by_merchant
  ON director.assessment_orders(owner_id, report_id, framework, stripe_account, livemode)
  WHERE state IN ('creating','open');
DROP INDEX IF EXISTS director.assessment_orders_one_checkout;

CREATE TABLE IF NOT EXISTS director.paid_assessments (
  order_id uuid PRIMARY KEY REFERENCES director.assessment_orders(id) ON DELETE CASCADE,
  review_id uuid NOT NULL REFERENCES director.reviews(id) ON DELETE CASCADE,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  result jsonb,
  model text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS paid_assessments_pending ON director.paid_assessments(next_attempt_at) WHERE result IS NULL;
REVOKE ALL ON director.paid_assessments FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON director.assessment_orders, director.assessment_payment_events, director.paid_assessments TO mid_production_runtime;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='mid_validation_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON director.paid_assessments TO mid_validation_runtime;
  END IF;
END $$;
COMMIT;
