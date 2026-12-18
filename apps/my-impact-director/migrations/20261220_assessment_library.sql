BEGIN;
CREATE TABLE IF NOT EXISTS director.assessment_human_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES director.reports(id) ON DELETE CASCADE,
  run_id uuid NOT NULL,
  framework text NOT NULL CHECK(framework IN ('excellence','claims','report')),
  recorded_by text NOT NULL REFERENCES director.users(id),
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS assessment_human_notes_run ON director.assessment_human_notes(report_id,run_id,framework,created_at DESC);
REVOKE ALL ON director.assessment_human_notes FROM PUBLIC;
DO $$ DECLARE runtime text;
BEGIN
  FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
      EXECUTE format('GRANT SELECT,INSERT ON director.assessment_human_notes TO %I', runtime);
    END IF;
  END LOOP;
END $$;
COMMIT;
