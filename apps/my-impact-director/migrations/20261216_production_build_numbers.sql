BEGIN;

CREATE TABLE IF NOT EXISTS director.production_build_numbers (
  deployment_id text PRIMARY KEY CHECK (deployment_id ~ '^dpl_[A-Za-z0-9]+$'),
  build_number integer NOT NULL UNIQUE CHECK (build_number > 0)
);

CREATE OR REPLACE FUNCTION director.allocate_production_build_number(deployment text)
RETURNS integer
LANGUAGE plpgsql
SET search_path TO pg_catalog
AS $$
DECLARE assigned integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('director.production_build_numbers', 0));
  SELECT build_number INTO assigned
  FROM director.production_build_numbers WHERE deployment_id=deployment;
  IF FOUND THEN RETURN assigned; END IF;

  INSERT INTO director.production_build_numbers(deployment_id, build_number)
  SELECT deployment, coalesce(max(build_number), 0) + 1
  FROM director.production_build_numbers
  RETURNING build_number INTO assigned;
  RETURN assigned;
END;
$$;

REVOKE ALL ON director.production_build_numbers FROM PUBLIC;
REVOKE ALL ON FUNCTION director.allocate_production_build_number(text) FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
    GRANT SELECT, INSERT ON director.production_build_numbers TO mid_production_runtime;
    GRANT EXECUTE ON FUNCTION director.allocate_production_build_number(text) TO mid_production_runtime;
  END IF;
END $$;

COMMIT;
