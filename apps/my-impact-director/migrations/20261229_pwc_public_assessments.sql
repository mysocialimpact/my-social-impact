-- Only the operator can stage public text and approve a result for publication.
-- An existing founder review is never updated or made public by this queue.
BEGIN;
CREATE TABLE IF NOT EXISTS director.pwc_public_assessments (
  entry_key text PRIMARY KEY,
  source_url text NOT NULL,
  document_url text NOT NULL,
  source_digest text NOT NULL,
  pages jsonb NOT NULL CHECK(jsonb_typeof(pages)='array' AND jsonb_array_length(pages) BETWEEN 1 AND 250),
  original_review_id uuid REFERENCES director.reviews(id) ON DELETE CASCADE,
  staged_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '180 days',
  started_at timestamptz,
  completed_at timestamptz,
  published_at timestamptz,
  model text,
  reserved_usd numeric,
  cost_usd numeric,
  failure text,
  findings jsonb,
  score jsonb,
  CHECK (published_at IS NULL OR (completed_at IS NOT NULL AND score IS NOT NULL AND
    score @> '{"provisional":false}' AND jsonb_typeof(score->'overall')='number'
    AND (score->>'overall')::numeric BETWEEN 0 AND 100))
);
REVOKE ALL ON director.pwc_public_assessments FROM PUBLIC;
DO $$ DECLARE runtime text;
BEGIN
  FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
      EXECUTE format('GRANT SELECT, UPDATE(started_at,completed_at,model,reserved_usd,cost_usd,failure,findings,score) ON director.pwc_public_assessments TO %I',runtime);
    END IF;
  END LOOP;
END $$;
COMMIT;
