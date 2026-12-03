BEGIN;
-- Keep usage amounts after report expiry, without retaining source material or findings.
CREATE TABLE IF NOT EXISTS director.report_ai_costs (
  event_key text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES director.users(id) ON DELETE CASCADE,
  report_id uuid NOT NULL,
  order_id uuid,
  occurred_at timestamptz NOT NULL,
  cost_usd numeric(14,6),
  incomplete boolean NOT NULL
);
CREATE INDEX IF NOT EXISTS report_ai_costs_owner_time ON director.report_ai_costs(owner_id,occurred_at);
CREATE INDEX IF NOT EXISTS report_ai_costs_order ON director.report_ai_costs(order_id) WHERE order_id IS NOT NULL;
CREATE OR REPLACE FUNCTION director.capture_report_ai_cost() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,occurred_at,cost_usd,incomplete)
    SELECT 'free:'||NEW.id,r.owner_id,r.id,NEW.created_at,NEW.cost_usd,
      NEW.cost_usd IS NULL OR (NEW.status='failed' AND NEW.cost_usd=0 AND coalesce(NEW.error_code,'') IN ('AI_INCOMPLETE','AI_INVALID_JSON','AI_TIMEOUT','TIMEOUT'))
    FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.id=NEW.review_id
    ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER capture_report_ai_cost AFTER INSERT ON director.processing_events
FOR EACH ROW EXECUTE FUNCTION director.capture_report_ai_cost();
INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,occurred_at,cost_usd,incomplete)
  SELECT 'free:'||e.id,r.owner_id,r.id,e.created_at,e.cost_usd,
    e.cost_usd IS NULL OR (e.status='failed' AND e.cost_usd=0 AND coalesce(e.error_code,'') IN ('AI_INCOMPLETE','AI_INVALID_JSON','AI_TIMEOUT','TIMEOUT'))
  FROM director.processing_events e JOIN director.reviews v ON v.id=e.review_id JOIN director.reports r ON r.id=v.report_id
  ON CONFLICT DO NOTHING;
-- Some older reviews retained only the job total. Keep any positive unallocated difference.
INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,occurred_at,cost_usd,incomplete)
  SELECT 'free-history:'||v.id,r.owner_id,r.id,v.updated_at,v.cost_usd-coalesce(sum(e.cost_usd),0),true
  FROM director.reviews v JOIN director.reports r ON r.id=v.report_id LEFT JOIN director.processing_events e ON e.review_id=v.id
  GROUP BY v.id,r.id HAVING v.cost_usd>coalesce(sum(e.cost_usd),0) ON CONFLICT DO NOTHING;
REVOKE ALL ON director.report_ai_costs FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
   GRANT SELECT,INSERT ON director.report_ai_costs TO mid_production_runtime;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_validation_runtime') THEN
   GRANT SELECT,INSERT ON director.report_ai_costs TO mid_validation_runtime;
 END IF;
END $$;
COMMIT;
