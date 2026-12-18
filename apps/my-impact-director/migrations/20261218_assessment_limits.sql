BEGIN;
ALTER TABLE director.paid_perspectives
 ADD COLUMN IF NOT EXISTS compact_checkpoint jsonb;
ALTER TABLE director.assessment_orders
 ADD COLUMN IF NOT EXISTS compact_engine boolean;
-- Historical orders retain their current engine and saved progress.
UPDATE director.assessment_orders SET compact_engine=false WHERE compact_engine IS NULL;
ALTER TABLE director.assessment_orders ALTER COLUMN compact_engine SET DEFAULT true;
CREATE TABLE IF NOT EXISTS director.assessment_reservations (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 scope text NOT NULL,
 step text NOT NULL,
 reserved_usd numeric(14,6) NOT NULL CHECK(reserved_usd>0),
 actual_usd numeric(14,6) CHECK(actual_usd>=0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assessment_reservations_scope ON director.assessment_reservations(scope);
REVOKE ALL ON director.assessment_reservations FROM PUBLIC;
DO $$ DECLARE runtime text;
BEGIN
 FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
 EXECUTE format('GRANT SELECT,INSERT,UPDATE(actual_usd) ON director.assessment_reservations TO %I',runtime);
 END IF;
 END LOOP;
END $$;
COMMIT;
