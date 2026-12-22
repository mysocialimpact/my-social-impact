BEGIN;
CREATE TABLE IF NOT EXISTS director.commercial_policy (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 revision integer NOT NULL DEFAULT 1,
 settings jsonb NOT NULL DEFAULT '{}',
 updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO director.commercial_policy DEFAULT VALUES ON CONFLICT DO NOTHING;
ALTER TABLE director.assessment_orders ADD COLUMN IF NOT EXISTS suggested_pence integer CHECK(suggested_pence BETWEEN 30 AND 1000000);
CREATE TABLE IF NOT EXISTS director.bundle_subsidies (
 owner_id text NOT NULL REFERENCES director.users(id) ON DELETE CASCADE,
 report_id uuid NOT NULL REFERENCES director.reports(id) ON DELETE CASCADE,
 tier text NOT NULL CHECK(tier IN ('advanced','ultimate','human')),
 minimum_pence integer NOT NULL CHECK(minimum_pence BETWEEN 30 AND 1000000),
 reason text NOT NULL CHECK(length(reason) BETWEEN 1 AND 300),
 expires_at timestamptz NOT NULL,
 PRIMARY KEY(owner_id,report_id,tier)
);
REVOKE ALL ON director.commercial_policy,director.bundle_subsidies FROM PUBLIC;
DO $$ DECLARE runtime text; BEGIN
 FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
 EXECUTE format('GRANT SELECT,UPDATE ON director.commercial_policy TO %I',runtime);
 EXECUTE format('GRANT SELECT,INSERT,UPDATE ON director.bundle_subsidies TO %I',runtime);
 END IF;
 END LOOP;
END $$;
COMMIT;
