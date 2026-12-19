BEGIN;
SET LOCAL lock_timeout = '3s';

ALTER TABLE director.assessment_orders
  ADD COLUMN IF NOT EXISTS founder_reassessment_of uuid
    REFERENCES director.assessment_orders(id) DEFERRABLE INITIALLY DEFERRED;

DO $$ BEGIN
  ALTER TABLE director.assessment_orders
    ADD CONSTRAINT assessment_orders_founder_reassessment_scope CHECK (
      founder_reassessment_of IS NULL OR (
        founder_reassessment_of <> id AND stripe_account='founder-test'
        AND NOT livemode AND NOT bundle AND framework='report' AND tier='ultimate'
        AND state='paid' AND amount_pence=0 AND paid_pence=0 AND ai_budget_usd IS NOT NULL
      )
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Keep the existing checkout uniqueness rule intact for all ordinary Founder
-- purchases. An explicitly linked Design reassessment gets a separate ledger.
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname='director'
    AND indexname='assessment_orders_founder_purchase' AND indexdef LIKE '%founder_reassessment_of IS NULL%'
  ) THEN
    CREATE UNIQUE INDEX assessment_orders_founder_initial_purchase
      ON director.assessment_orders(owner_id,report_id,(CASE WHEN bundle THEN 'bundle' ELSE framework END),tier)
      WHERE stripe_account='founder-test' AND founder_reassessment_of IS NULL;
    DROP INDEX director.assessment_orders_founder_purchase;
    ALTER INDEX director.assessment_orders_founder_initial_purchase RENAME TO assessment_orders_founder_purchase;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS assessment_orders_one_founder_reassessment
  ON director.assessment_orders(founder_reassessment_of) WHERE founder_reassessment_of IS NOT NULL;

DO $$ DECLARE runtime text;
BEGIN
  FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
      EXECUTE format('GRANT SELECT(founder_reassessment_of) ON director.assessment_orders TO %I',runtime);
    END IF;
  END LOOP;
END $$;
COMMIT;
