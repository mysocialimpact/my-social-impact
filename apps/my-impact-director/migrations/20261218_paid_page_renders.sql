BEGIN;
CREATE TABLE IF NOT EXISTS director.paid_page_renders (
  report_id uuid NOT NULL REFERENCES director.reports(id) ON DELETE CASCADE,
  render_version text NOT NULL,
  page integer NOT NULL CHECK (page BETWEEN 1 AND 100),
  jpeg bytea NOT NULL CHECK (octet_length(jpeg) BETWEEN 1 AND 3000000),
  PRIMARY KEY (report_id, render_version, page)
);
REVOKE ALL ON director.paid_page_renders FROM PUBLIC;
DO $$ DECLARE runtime text;
BEGIN
  FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
      EXECUTE format('GRANT SELECT, INSERT ON director.paid_page_renders TO %I',runtime);
    END IF;
  END LOOP;
END $$;
COMMIT;
