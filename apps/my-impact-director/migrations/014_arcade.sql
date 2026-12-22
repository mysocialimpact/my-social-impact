BEGIN;
CREATE TABLE IF NOT EXISTS director.arcade_releases (
  slot text NOT NULL CHECK (slot IN ('A','B','C','D')),
  sha256 text NOT NULL CHECK (sha256 ~ '^[a-f0-9]{64}$'),
  creator text NOT NULL CHECK (length(trim(creator)) > 0),
  development_settings jsonb NOT NULL,
  archive_ref text NOT NULL,
  parent_slot text,
  parent_sha256 text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (slot,sha256),
  FOREIGN KEY (parent_slot,parent_sha256) REFERENCES director.arcade_releases(slot,sha256),
  CHECK ((slot='D' AND parent_slot IS NOT NULL AND parent_slot='C' AND parent_sha256 IS NOT NULL)
      OR (slot<>'D' AND parent_slot IS NULL AND parent_sha256 IS NULL))
);
CREATE TABLE IF NOT EXISTS director.arcade_plays (
  token_hash text PRIMARY KEY,
  slot text NOT NULL,
  sha256 text NOT NULL,
  played_at timestamptz NOT NULL DEFAULT now(),
  scores jsonb,
  FOREIGN KEY (slot,sha256) REFERENCES director.arcade_releases(slot,sha256)
);
REVOKE ALL ON director.arcade_plays,director.arcade_releases FROM PUBLIC;
DO $$
DECLARE runtime_role text;
BEGIN
  FOREACH runtime_role IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS(SELECT FROM pg_roles WHERE rolname=runtime_role) THEN
      EXECUTE format('REVOKE ALL ON director.arcade_releases,director.arcade_plays FROM %I',runtime_role);
      EXECUTE format('GRANT SELECT(slot,sha256,creator) ON director.arcade_releases TO %I',runtime_role);
      EXECUTE format('GRANT SELECT,INSERT,UPDATE(scores) ON director.arcade_plays TO %I',runtime_role);
    END IF;
  END LOOP;
END $$;
COMMIT;
