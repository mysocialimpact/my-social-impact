CREATE TABLE IF NOT EXISTS director.ai_readiness (
  account_id text PRIMARY KEY REFERENCES director.users(id) ON DELETE CASCADE,
  revision integer NOT NULL CHECK (revision > 0),
  progress jsonb NOT NULL
);

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'mid_production_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON director.ai_readiness TO mid_production_runtime;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'mid_validation_runtime') THEN
    GRANT SELECT, INSERT, UPDATE ON director.ai_readiness TO mid_validation_runtime;
  END IF;
END $$;
