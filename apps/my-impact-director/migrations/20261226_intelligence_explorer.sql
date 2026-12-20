BEGIN;
ALTER TABLE director.bi_tokens ADD COLUMN IF NOT EXISTS catalogue boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS bi_directory ON director.bi_records(lower(rtrim(data->>'directory','/'))) WHERE kind='organisation';
CREATE UNIQUE INDEX IF NOT EXISTS bi_lab_id ON director.bi_records((data->>'labId')) WHERE kind='organisation';
CREATE TABLE IF NOT EXISTS director.bi_choices(
 org uuid PRIMARY KEY REFERENCES director.bi_records(id) ON DELETE CASCADE,
 choice text NOT NULL CHECK(choice IN ('Saved','Dismissed','Open')),
 changed timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS director.bi_capital(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 person uuid NOT NULL REFERENCES director.bi_records(id) ON DELETE CASCADE,
 score smallint CHECK(score between 0 and 100), dimensions jsonb NOT NULL,
 reason text NOT NULL, record uuid, at timestamptz NOT NULL DEFAULT clock_timestamp());
CREATE INDEX IF NOT EXISTS bi_capital_latest ON director.bi_capital(person,id desc);
CREATE TABLE IF NOT EXISTS director.bi_runs(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), started timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL, summary jsonb NOT NULL DEFAULT '{}');
DO $$ DECLARE who text := CASE current_database() WHEN 'my_impact_director' THEN 'mid_production_runtime' ELSE 'mid_validation_runtime' END;
BEGIN
IF EXISTS(SELECT FROM pg_roles WHERE rolname=who) THEN
EXECUTE format('GRANT SELECT,INSERT,UPDATE ON director.bi_choices,director.bi_runs TO %I',who);
EXECUTE format('GRANT SELECT,INSERT ON director.bi_capital TO %I',who);
END IF;
END $$;
COMMIT;
