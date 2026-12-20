BEGIN;
CREATE TABLE IF NOT EXISTS director.bi_work (
 org uuid REFERENCES director.bi_records ON DELETE CASCADE,
 stream text CHECK(stream in ('Gmail','LinkedIn','Contacts','Reports','Company','News')),
 status text NOT NULL DEFAULT 'Waiting' CHECK(status in ('Waiting','Found','Empty','Blocked','Partial')),
 checked timestamptz, detail jsonb NOT NULL DEFAULT '{}', PRIMARY KEY (org,stream)
);
CREATE INDEX IF NOT EXISTS bi_work_queue ON director.bi_work(stream,status,checked);
CREATE TABLE IF NOT EXISTS director.bi_network (
 id text PRIMARY KEY, data jsonb NOT NULL,
 org uuid REFERENCES director.bi_records ON DELETE SET NULL,
 person uuid REFERENCES director.bi_records ON DELETE SET NULL,
 method text, imported timestamptz DEFAULT now(), updated timestamptz DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bi_network_org ON director.bi_network(org);
CREATE OR REPLACE FUNCTION director.bi_queue_org() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 INSERT INTO director.bi_work(org,stream,status,checked)
 SELECT NEW.id,s,CASE WHEN s='Company' AND NEW.data?'labId' THEN 'Found' ELSE 'Waiting' END,
 CASE WHEN s='Company' AND NEW.data?'labId' THEN NEW.updated END
 FROM unnest(array['Gmail','LinkedIn','Contacts','Reports','Company','News']) s ON CONFLICT DO NOTHING;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS bi_enqueue ON director.bi_records;
CREATE TRIGGER bi_enqueue AFTER INSERT ON director.bi_records FOR EACH ROW WHEN (NEW.kind='organisation') EXECUTE FUNCTION director.bi_queue_org();
INSERT INTO director.bi_work(org,stream,status,checked)
SELECT r.id,s,CASE WHEN s='Company' AND r.data?'labId' THEN 'Found' ELSE 'Waiting' END,
 CASE WHEN s='Company' AND r.data?'labId' THEN r.updated END
FROM director.bi_records r CROSS JOIN unnest(array['Gmail','LinkedIn','Contacts','Reports','Company','News']) s
WHERE r.kind='organisation' ON CONFLICT DO NOTHING;
REVOKE ALL ON director.bi_work,director.bi_network FROM PUBLIC;
DO $$ DECLARE who text := CASE current_database() WHEN 'my_impact_director' THEN 'mid_production_runtime' ELSE 'mid_validation_runtime' END;
BEGIN
IF EXISTS(SELECT FROM pg_roles WHERE rolname=who) THEN
EXECUTE format('GRANT SELECT,INSERT,UPDATE ON director.bi_work TO %I',who);
EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON director.bi_network TO %I',who);
END IF;
END $$;
COMMIT;
