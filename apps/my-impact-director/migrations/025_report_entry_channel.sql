BEGIN;
-- Channel is provenance, never an access grant or research permission.
-- Historical rows remain NULL: a presentation query string is not provenance.
ALTER TABLE director.reports ADD COLUMN IF NOT EXISTS entry_channel text
  CHECK (entry_channel IN ('my-impact-director', 'sorp2026'));
ALTER TABLE director.uploads ADD COLUMN IF NOT EXISTS entry_channel text
  CHECK (entry_channel IN ('my-impact-director', 'sorp2026'));
COMMIT;
