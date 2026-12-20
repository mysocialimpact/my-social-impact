BEGIN;
CREATE TABLE IF NOT EXISTS director.bi_records(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK(kind IN ('organisation','person','report','trigger','relationship','progress','draft','policy')),
 org uuid REFERENCES director.bi_records ON DELETE CASCADE,
 person uuid REFERENCES director.bi_records ON DELETE CASCADE,
 data jsonb NOT NULL, evidence jsonb NOT NULL DEFAULT '{}',
 created timestamptz NOT NULL DEFAULT now(), updated timestamptz NOT NULL DEFAULT now(),
 revision integer NOT NULL DEFAULT 1,
 CHECK ((kind='organisation')=(org IS NULL))
);
CREATE INDEX IF NOT EXISTS bi_org ON director.bi_records(org,kind);
CREATE UNIQUE INDEX IF NOT EXISTS bi_company ON director.bi_records(lower(data->>'registration')) WHERE kind='organisation' AND data->>'country'='United Kingdom';
CREATE UNIQUE INDEX IF NOT EXISTS bi_domain ON director.bi_records((data->>'domain')) WHERE kind='organisation';
CREATE UNIQUE INDEX IF NOT EXISTS bi_name ON director.bi_records((data->>'identity')) WHERE kind='organisation';
CREATE UNIQUE INDEX IF NOT EXISTS bi_business_email ON director.bi_records(org, lower(data->>'email')) WHERE kind='person' AND data->>'ended' IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS bi_document ON director.bi_records(org,kind,(data->>'url')) WHERE kind IN ('report','trigger');
CREATE UNIQUE INDEX IF NOT EXISTS bi_policy ON director.bi_records(org) WHERE kind='policy';
CREATE UNIQUE INDEX IF NOT EXISTS bi_pending ON director.bi_records(person) WHERE kind='draft' AND data->>'stage' IN ('Draft prepared','Approved','Sending','Check Gmail');
CREATE TABLE IF NOT EXISTS director.bi_history(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor text NOT NULL, action text NOT NULL, record uuid,
 fields text[] NOT NULL DEFAULT '{}', source text, confidence int, at timestamptz NOT NULL DEFAULT now(),
 request text, digest text, UNIQUE(actor,request)
);
CREATE INDEX IF NOT EXISTS bi_history_record ON director.bi_history(record);
CREATE TABLE IF NOT EXISTS director.bi_tokens(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), label text NOT NULL, digest text UNIQUE NOT NULL, expires timestamptz NOT NULL DEFAULT now()+interval '90 days');
CREATE TABLE IF NOT EXISTS director.bi_settings(id boolean PRIMARY KEY CHECK(id), data jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS director.bi_suppression(digest text PRIMARY KEY, created timestamptz DEFAULT now());
DO $$ DECLARE who text := CASE current_database() WHEN 'my_impact_director' THEN 'mid_production_runtime' ELSE 'mid_validation_runtime' END;
BEGIN
IF EXISTS(SELECT FROM pg_roles WHERE rolname=who) THEN
EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON director.bi_records,director.bi_tokens,director.bi_settings TO %I',who);
EXECUTE format('GRANT SELECT,INSERT ON director.bi_history,director.bi_suppression TO %I',who);
EXECUTE format('GRANT UPDATE(source) ON director.bi_history TO %I',who);
END IF;
END $$;
COMMIT;
