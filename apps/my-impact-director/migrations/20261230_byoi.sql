BEGIN;
create table if not exists director.bi_byoi(
 id uuid primary key default gen_random_uuid(), code text unique, challenge text,
 writable boolean not null, access_hash text unique, refresh_hash text unique,
 expires timestamptz not null default now()+interval '3 minutes', access_until timestamptz,
 read_at timestamptz, write_at timestamptz);
DO $$ DECLARE who text := CASE current_database() WHEN 'my_impact_director' THEN 'mid_production_runtime' ELSE 'mid_validation_runtime' END;
BEGIN
IF EXISTS(SELECT FROM pg_roles WHERE rolname=who) THEN
EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON director.bi_byoi TO %I',who);
END IF;
END $$;
COMMIT;
