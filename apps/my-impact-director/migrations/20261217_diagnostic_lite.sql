-- Install with the normal migration owner. No changes to locked assessment rounds.
CREATE TABLE IF NOT EXISTS mid_excellence.lite_bank (
 version text NOT NULL, pillar text NOT NULL, questions jsonb NOT NULL CHECK(jsonb_array_length(questions)=25),
 PRIMARY KEY(version,pillar)
);
CREATE TABLE IF NOT EXISTS mid_excellence.lite_answers (
 organisation_id text REFERENCES mid_excellence.organisations ON DELETE CASCADE,
 user_id text REFERENCES mid_excellence.users ON DELETE CASCADE,
 pillar text, version text, revision integer NOT NULL, answers jsonb NOT NULL,
 answered integer NOT NULL CHECK (answered between 0 and 25),
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(organisation_id,user_id,pillar,version),
 FOREIGN KEY(version,pillar) REFERENCES mid_excellence.lite_bank
);
-- Capability on an existing client agreement. No invoices, prices or independent subscriptions.
CREATE TABLE IF NOT EXISTS mid_excellence.lite_access (
 id uuid PRIMARY KEY, organisation_id text NOT NULL REFERENCES mid_excellence.organisations ON DELETE CASCADE,
 plan text NOT NULL CHECK(plan IN ('Supported','Director','Bespoke')),
 agreement_ref text NOT NULL, confirmed_by text NOT NULL, confirmed_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, revoked_at timestamptz
);
CREATE TABLE IF NOT EXISTS mid_excellence.lite_interviews (
 id uuid PRIMARY KEY, organisation_id text NOT NULL REFERENCES mid_excellence.organisations ON DELETE CASCADE,
 user_id text NOT NULL REFERENCES mid_excellence.users ON DELETE CASCADE, pillar text NOT NULL, version text NOT NULL,
 FOREIGN KEY(version,pillar) REFERENCES mid_excellence.lite_bank,
 basis jsonb NOT NULL, basis_revision integer NOT NULL, consent_version text NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 shared_at timestamptz, completed_at timestamptz, paused boolean NOT NULL DEFAULT false,
 access_id uuid REFERENCES mid_excellence.lite_access ON DELETE RESTRICT, revision integer NOT NULL DEFAULT 1,
 turns jsonb NOT NULL, draft text NOT NULL DEFAULT '', summary jsonb,
 active_seconds int NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS lite_one_free ON mid_excellence.lite_interviews (organisation_id) WHERE access_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS lite_one_open ON mid_excellence.lite_interviews (organisation_id,user_id,pillar) WHERE completed_at IS NULL;
CREATE TABLE IF NOT EXISTS mid_excellence.lite_events (
 id uuid PRIMARY KEY, organisation_id text NOT NULL REFERENCES mid_excellence.organisations ON DELETE CASCADE,
 interview uuid REFERENCES mid_excellence.lite_interviews ON DELETE CASCADE,
 event text NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(), model text,
 input_tokens int, output_tokens int, cost_usd numeric, latency_ms int
);
DO $$
DECLARE runtime text;
BEGIN
 FOREACH runtime IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
 IF EXISTS (SELECT FROM pg_roles WHERE rolname=runtime) THEN
 EXECUTE format('REVOKE INSERT, UPDATE, DELETE ON mid_excellence.lite_bank FROM %I',runtime);
 EXECUTE format('REVOKE DELETE ON mid_excellence.lite_answers,mid_excellence.lite_interviews,mid_excellence.lite_access FROM %I',runtime);
 EXECUTE format('REVOKE UPDATE, DELETE ON mid_excellence.lite_events FROM %I',runtime);
 EXECUTE format('GRANT SELECT ON mid_excellence.lite_bank TO %I', runtime);
 EXECUTE format('GRANT SELECT, INSERT, UPDATE ON mid_excellence.lite_answers,mid_excellence.lite_interviews,mid_excellence.lite_access TO %I',runtime);
 EXECUTE format('GRANT SELECT, INSERT ON mid_excellence.lite_events TO %I',runtime);
 END IF;
 END LOOP;
END $$;
