BEGIN;
CREATE TABLE IF NOT EXISTS director.human_reviews (
 order_id uuid PRIMARY KEY REFERENCES director.assessment_orders(id) ON DELETE CASCADE,
 report_id uuid NOT NULL REFERENCES director.reports(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','in_review','delivered')),
 reviewer_id text, reviewer_name text, due_at timestamptz,
 judgement text NOT NULL DEFAULT '', actions text NOT NULL DEFAULT '',
 minutes_spent integer CHECK (minutes_spent > 0), actual_cost_pence integer CHECK (actual_cost_pence >= 0),
 completed_at timestamptz, revision integer NOT NULL DEFAULT 0,
 CHECK (status='booked' OR reviewer_id IS NOT NULL),
 CHECK ((status='delivered')=(completed_at IS NOT NULL)),
 CHECK (status <> 'delivered' OR (minutes_spent IS NOT NULL AND length(trim(judgement))>=20 AND length(trim(actions))>=10))
);
REVOKE ALL ON director.human_reviews FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='mid_production_runtime') THEN GRANT SELECT,INSERT,UPDATE ON director.human_reviews TO mid_production_runtime; END IF;
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='mid_validation_runtime') THEN GRANT SELECT,INSERT,UPDATE ON director.human_reviews TO mid_validation_runtime; END IF;
END $$;
COMMIT;
