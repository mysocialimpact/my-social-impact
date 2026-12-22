BEGIN;
ALTER TABLE director.reports
 ADD COLUMN IF NOT EXISTS initiated_by text REFERENCES director.users(id),
 ADD COLUMN IF NOT EXISTS origin text CHECK(origin IN ('customer','founder','test','unclassified')),
 ADD COLUMN IF NOT EXISTS founder_source_consent boolean NOT NULL DEFAULT false;
ALTER TABLE director.reviews
 ADD COLUMN IF NOT EXISTS initiated_by text REFERENCES director.users(id),
 ADD COLUMN IF NOT EXISTS origin text CHECK(origin IN ('customer','founder','test','unclassified'));
CREATE INDEX IF NOT EXISTS reports_initiator ON director.reports(initiated_by);
CREATE INDEX IF NOT EXISTS reviews_initiator ON director.reviews(initiated_by);
CREATE INDEX IF NOT EXISTS founder_notes_resource ON director.audit(resource_id,created_at DESC) WHERE action='founder-note';
COMMIT;
