BEGIN;
CREATE TABLE IF NOT EXISTS director.meeting_book_events (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  order_id uuid NOT NULL REFERENCES director.assessment_orders(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('booking.confirmed','deposit.paid','deposit.refunded','project.completed')),
  occurred_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  retry_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  UNIQUE(order_id,kind)
);
CREATE INDEX IF NOT EXISTS meeting_books_pending ON director.meeting_book_events(retry_at,sequence) WHERE delivered_at IS NULL;
REVOKE ALL ON director.meeting_book_events FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
   GRANT SELECT,INSERT,UPDATE ON director.meeting_book_events TO mid_production_runtime;
   GRANT USAGE ON SEQUENCE director.meeting_book_events_sequence_seq TO mid_production_runtime;
 END IF;
END $$;
COMMIT;
