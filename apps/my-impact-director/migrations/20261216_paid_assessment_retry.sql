-- Retain the lifetime attempt number used for cost audit keys when a
-- customer retries an exhausted assessment. Existing jobs start at offset 0.
ALTER TABLE director.paid_assessments
 ADD COLUMN IF NOT EXISTS retry_offset integer NOT NULL DEFAULT 0 CHECK (retry_offset>=0 AND retry_offset<=attempts);
