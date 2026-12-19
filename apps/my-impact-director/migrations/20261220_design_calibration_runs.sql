BEGIN;
CREATE TABLE IF NOT EXISTS director.lab_design_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES director.lab_experiments(id),
  case_key text NOT NULL,
  stage text NOT NULL,
  attempt integer NOT NULL CHECK (attempt BETWEEN 1 AND 2),
  state text NOT NULL CHECK (state IN ('running','completed','failed')),
  telemetry jsonb,
  reserved_usd numeric(12,6) CHECK (reserved_usd > 0),
  actual_usd numeric(12,6) CHECK (actual_usd >= 0),
  result jsonb,
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  CONSTRAINT lab_design_stage_attempt UNIQUE(experiment_id,case_key,stage,attempt)
);
REVOKE ALL ON director.lab_design_stages FROM PUBLIC;
DO $$ DECLARE role_name text; BEGIN
  FOREACH role_name IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=role_name) THEN
      EXECUTE format('GRANT SELECT,INSERT,UPDATE ON director.lab_design_stages TO %I',role_name);
    END IF;
  END LOOP;
END $$;
COMMIT;
