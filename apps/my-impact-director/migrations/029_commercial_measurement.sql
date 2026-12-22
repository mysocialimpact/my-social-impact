BEGIN;
-- Keep lifecycle counts after a source expires. No filenames, findings or document contents.
CREATE OR REPLACE FUNCTION director.capture_commercial_entry() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata,created_at)
      VALUES(NEW.owner_id,'commercial-upload',NEW.id::text,'commercial-upload:'||NEW.id,
        jsonb_build_object('origin',NEW.origin,'platform',to_jsonb(NEW)->>'entry_platform'),NEW.created_at) ON CONFLICT(event_key) DO NOTHING;
  END IF;
  IF NEW.commercial_model='snapshot_v1' AND NEW.free_perspective IS NOT NULL THEN
    INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata)
      VALUES(NEW.owner_id,'commercial-perspective',NEW.id::text,'commercial-perspective:'||NEW.id,
        jsonb_build_object('framework',NEW.free_perspective,'origin',NEW.origin,'platform',to_jsonb(NEW)->>'entry_platform')) ON CONFLICT(event_key) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER capture_commercial_entry AFTER INSERT OR UPDATE OF free_perspective ON director.reports
FOR EACH ROW EXECUTE FUNCTION director.capture_commercial_entry();
INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata,created_at)
 SELECT owner_id,'commercial-upload',id::text,'commercial-upload:'||id,jsonb_build_object('origin',origin,'platform',to_jsonb(r)->>'entry_platform'),created_at
 FROM director.reports r ON CONFLICT(event_key) DO NOTHING;
INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata,created_at)
 SELECT r.owner_id,'commercial-perspective',r.id::text,'commercial-perspective:'||r.id,
 jsonb_build_object('framework',r.free_perspective,'origin',r.origin),c.created_at
 FROM director.reports r JOIN director.free_snapshot_choices c ON c.owner_id=r.owner_id AND c.sha256=r.sha256
 WHERE r.commercial_model='snapshot_v1' AND r.free_perspective=c.perspective ON CONFLICT(event_key) DO NOTHING;
CREATE INDEX IF NOT EXISTS commercial_lifecycle_time ON director.audit(action,created_at)
 WHERE action IN ('commercial-upload','commercial-perspective','commercial-complete','commercial-fulfilled');

CREATE INDEX IF NOT EXISTS commercial_completion_report ON director.audit((metadata->>'report'),created_at) WHERE action='commercial-complete';
-- Keep the source UUID for cash attribution after the foreign key to the source is cleared.
ALTER TABLE director.contributions ADD COLUMN IF NOT EXISTS source_report_id uuid;
UPDATE director.contributions SET source_report_id=report_id WHERE report_id IS NOT NULL AND source_report_id IS NULL;
CREATE OR REPLACE FUNCTION director.capture_contribution_report() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.source_report_id=coalesce(NEW.source_report_id,NEW.report_id);
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER capture_contribution_report BEFORE INSERT OR UPDATE OF report_id ON director.contributions
FOR EACH ROW EXECUTE FUNCTION director.capture_contribution_report();

ALTER TABLE director.report_ai_costs ADD COLUMN IF NOT EXISTS free_review_id uuid;
CREATE INDEX IF NOT EXISTS report_ai_costs_free_review ON director.report_ai_costs(free_review_id) WHERE free_review_id IS NOT NULL;
CREATE OR REPLACE FUNCTION director.capture_report_ai_cost() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO director.report_ai_costs(event_key,owner_id,report_id,free_review_id,perspective,model,input_tokens,output_tokens,occurred_at,cost_usd,incomplete)
    SELECT 'free:'||NEW.id,r.owner_id,r.id,v.id,v.framework,NEW.model,NEW.input_tokens,NEW.output_tokens,NEW.created_at,NEW.cost_usd,
      NEW.cost_usd IS NULL OR (NEW.status='failed' AND NEW.cost_usd=0 AND coalesce(NEW.error_code,'') IN ('AI_INCOMPLETE','AI_INVALID_JSON','AI_TIMEOUT','TIMEOUT'))
    FROM director.reviews v JOIN director.reports r ON r.id=v.report_id WHERE v.id=NEW.review_id ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
UPDATE director.report_ai_costs c SET free_review_id=v.id,perspective=v.framework,model=e.model,input_tokens=e.input_tokens,output_tokens=e.output_tokens
FROM director.processing_events e JOIN director.reviews v ON v.id=e.review_id WHERE c.event_key='free:'||e.id AND c.free_review_id IS NULL;
UPDATE director.report_ai_costs c SET free_review_id=v.id,perspective=v.framework
FROM director.reviews v WHERE c.event_key='free-history:'||v.id AND c.free_review_id IS NULL;
COMMIT;
