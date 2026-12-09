BEGIN;
CREATE TABLE IF NOT EXISTS director.founder_followups (
 owner_id text PRIMARY KEY REFERENCES director.users(id) ON DELETE CASCADE,
 status text NOT NULL CHECK(status IN ('New','To contact','Contacted','Awaiting response','In conversation','Converted','No further action')),
 source text CHECK(source IN ('organic','existing','outreach','test')),
 note text NOT NULL DEFAULT '',
 last_contact date, next_followup date,
 revision integer NOT NULL DEFAULT 1,
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON director.founder_followups FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
 GRANT SELECT,INSERT,UPDATE,DELETE ON director.founder_followups TO mid_production_runtime;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_validation_runtime') THEN
 GRANT SELECT,INSERT,UPDATE,DELETE ON director.founder_followups TO mid_validation_runtime;
 END IF;
END $$;
COMMIT;
