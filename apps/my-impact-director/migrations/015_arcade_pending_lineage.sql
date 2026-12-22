BEGIN;
-- A supplied Game D may be played and rated while its source lineage is reviewed.
-- A verified parent must still reference an existing Game C release.
ALTER TABLE director.arcade_releases
  DROP CONSTRAINT arcade_releases_check,
  ADD CONSTRAINT arcade_releases_check CHECK (
    (slot <> 'D' AND parent_slot IS NULL AND parent_sha256 IS NULL)
    OR (slot = 'D' AND (
      (parent_slot IS NOT NULL AND parent_slot = 'C' AND parent_sha256 IS NOT NULL)
      OR (parent_slot IS NULL AND parent_sha256 IS NULL
          AND development_settings @> '{"lineage_status":"unverified"}'::jsonb)
    ))
  );
COMMIT;
