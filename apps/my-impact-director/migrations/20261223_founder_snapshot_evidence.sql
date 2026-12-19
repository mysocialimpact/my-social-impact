BEGIN;
CREATE TABLE IF NOT EXISTS director.review_founder_evidence (
  review_id uuid PRIMARY KEY REFERENCES director.reviews ON DELETE CASCADE,
  criteria jsonb NOT NULL CHECK (jsonb_typeof(criteria)='array'),
  recorded_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON director.review_founder_evidence FROM PUBLIC;
ALTER TABLE director.paid_perspectives ADD COLUMN IF NOT EXISTS founder_claim_analysis jsonb;
DO $$ DECLARE runtime text;
BEGIN
  FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
      EXECUTE format('GRANT SELECT,INSERT ON director.review_founder_evidence TO %I',runtime);
      EXECUTE format('GRANT SELECT(founder_claim_analysis),UPDATE(founder_claim_analysis) ON director.paid_perspectives TO %I',runtime);
    END IF;
  END LOOP;
END $$;
COMMIT;
