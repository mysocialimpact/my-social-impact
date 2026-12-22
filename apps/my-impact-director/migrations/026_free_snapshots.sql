BEGIN;

-- Keep every existing report, result, consent and promise on its original terms.
ALTER TABLE director.reports ADD COLUMN IF NOT EXISTS commercial_model text NOT NULL DEFAULT 'legacy' CHECK (commercial_model IN ('legacy','snapshot_v1'));
ALTER TABLE director.reports ADD COLUMN IF NOT EXISTS free_perspective text CHECK (free_perspective IN ('claims','excellence'));

-- Keep only a fingerprint and selection after deletion. Forget these with the account.
CREATE TABLE IF NOT EXISTS director.free_snapshot_choices (
  owner_id text NOT NULL REFERENCES director.users(id) ON DELETE CASCADE,
  sha256 text NOT NULL,
  perspective text NOT NULL CHECK (perspective IN ('claims','excellence')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id,sha256)
);
CREATE INDEX IF NOT EXISTS free_snapshot_choices_owner_time ON director.free_snapshot_choices(owner_id,created_at DESC);
REVOKE ALL ON director.free_snapshot_choices FROM PUBLIC;

DO $$ DECLARE runtime text; BEGIN
  FOR runtime IN SELECT rolname FROM pg_roles WHERE rolname IN ('mid_production_runtime','mid_validation_runtime') LOOP
    EXECUTE format('GRANT SELECT,INSERT ON director.free_snapshot_choices TO %I',runtime);
  END LOOP;
END $$;

COMMIT;
