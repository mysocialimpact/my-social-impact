BEGIN;
-- Reuse Founder enquiry permissions and one consent record per calendar booking.
ALTER TABLE director.enquiries
  ADD COLUMN IF NOT EXISTS calendar_founding_place integer
    UNIQUE REFERENCES director.founding_50_places(place);
COMMIT;
