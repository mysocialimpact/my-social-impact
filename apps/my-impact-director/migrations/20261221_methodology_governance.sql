BEGIN;
CREATE TABLE IF NOT EXISTS director.methodology_versions (
  framework text NOT NULL CHECK (framework IN ('report','excellence','claims')),
  version text NOT NULL CHECK (version ~ '^[0-9]+\.[0-9]+\.[0-9]+$'),
  definition jsonb NOT NULL,
  PRIMARY KEY (framework, version)
);
CREATE TABLE IF NOT EXISTS director.methodology_releases (
  framework text NOT NULL,
  version text NOT NULL,
  deployment_id text NOT NULL,
  activated_at timestamptz NOT NULL,
  PRIMARY KEY (framework, version),
  FOREIGN KEY (framework, version) REFERENCES director.methodology_versions
);
CREATE OR REPLACE FUNCTION director.reject_methodology_rewrite() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Published methodology records are immutable; publish a separate version';
END $$;
DO $$ BEGIN
  CREATE TRIGGER immutable_methodology BEFORE UPDATE OR DELETE OR TRUNCATE ON director.methodology_versions
  FOR EACH STATEMENT EXECUTE FUNCTION director.reject_methodology_rewrite();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER immutable_methodology_release BEFORE UPDATE OR DELETE OR TRUNCATE ON director.methodology_releases
  FOR EACH STATEMENT EXECUTE FUNCTION director.reject_methodology_rewrite();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE director.reviews ADD COLUMN IF NOT EXISTS intelligence_config jsonb;
ALTER TABLE director.paid_perspectives ADD COLUMN IF NOT EXISTS intelligence_config jsonb;
CREATE OR REPLACE FUNCTION director.preserve_assessment_intelligence() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.intelligence_config IS NOT NULL AND NEW.intelligence_config IS DISTINCT FROM OLD.intelligence_config THEN
    RAISE EXCEPTION 'An assessment intelligence configuration cannot be replaced';
  END IF;
  IF TG_TABLE_NAME='paid_perspectives' THEN
    IF OLD.methodology_version IS NOT NULL AND NEW.methodology_version IS DISTINCT FROM OLD.methodology_version THEN
      RAISE EXCEPTION 'An assessment methodology version cannot be replaced';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DO $$ BEGIN
  CREATE TRIGGER review_intelligence_version BEFORE UPDATE OF intelligence_config ON director.reviews
  FOR EACH ROW EXECUTE FUNCTION director.preserve_assessment_intelligence();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE TRIGGER perspective_intelligence_version BEFORE UPDATE OF intelligence_config,methodology_version ON director.paid_perspectives
  FOR EACH ROW EXECUTE FUNCTION director.preserve_assessment_intelligence();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ DECLARE runtime text;
BEGIN
  FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
      EXECUTE format('GRANT SELECT ON director.methodology_versions,director.methodology_releases TO %I', runtime);
      EXECUTE format('GRANT SELECT(intelligence_config),UPDATE(intelligence_config) ON director.reviews TO %I', runtime);
      EXECUTE format('GRANT SELECT(intelligence_config),INSERT(intelligence_config),UPDATE(intelligence_config) ON director.paid_perspectives TO %I', runtime);
    END IF;
  END LOOP;
END $$;
COMMIT;
