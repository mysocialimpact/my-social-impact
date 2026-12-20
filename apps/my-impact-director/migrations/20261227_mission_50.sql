BEGIN;
CREATE TABLE IF NOT EXISTS director.bi_mission (
 place integer PRIMARY KEY REFERENCES director.founding_50_places(place),
 org uuid UNIQUE REFERENCES director.bi_records(id) ON DELETE SET NULL,
 person uuid REFERENCES director.bi_records(id) ON DELETE SET NULL,
 report uuid REFERENCES director.bi_records(id) ON DELETE SET NULL,
 held date,
 revision integer NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS director.bi_observations (
 observation text PRIMARY KEY,
 org uuid NOT NULL REFERENCES director.bi_records(id) ON DELETE CASCADE,
 category text NOT NULL, source text NOT NULL, observed date NOT NULL,
 confidence integer CHECK (confidence BETWEEN 1 AND 100),
 facts jsonb NOT NULL, imported timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bi_observation_org ON director.bi_observations(org);
REVOKE ALL ON director.bi_mission,director.bi_observations FROM PUBLIC;
DO $$ DECLARE who text := CASE current_database() WHEN 'my_impact_director' THEN 'mid_production_runtime' ELSE 'mid_validation_runtime' END;
BEGIN
IF EXISTS(SELECT FROM pg_roles WHERE rolname=who) THEN
EXECUTE format('GRANT SELECT,INSERT,UPDATE ON director.bi_mission TO %I',who);
EXECUTE format('GRANT SELECT,DELETE ON director.bi_observations TO %I',who);
END IF;
END $$;
COMMIT;
