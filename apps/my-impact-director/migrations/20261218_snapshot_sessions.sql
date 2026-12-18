BEGIN;
-- Both routes share the original lifetime counter, including all previous awards.
ALTER TABLE director.founding_50_places
  ADD COLUMN IF NOT EXISTS snapshot_id uuid UNIQUE REFERENCES director.reviews(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS snapshot_owner text REFERENCES director.users(id) ON DELETE SET NULL;
COMMIT;
