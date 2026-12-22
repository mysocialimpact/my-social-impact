BEGIN;
ALTER TABLE director.assessment_orders
 ADD COLUMN IF NOT EXISTS meeting_credit_pence integer NOT NULL DEFAULT 0 CHECK(meeting_credit_pence>=0),
 ADD COLUMN IF NOT EXISTS meeting_discount_pence integer NOT NULL DEFAULT 0 CHECK(meeting_discount_pence>=0),
 ADD COLUMN IF NOT EXISTS meeting_promo_code text REFERENCES director.assessment_promotions(code),
 ADD COLUMN IF NOT EXISTS checked_at timestamptz,
 ADD COLUMN IF NOT EXISTS meeting_at timestamptz,
 ADD COLUMN IF NOT EXISTS meeting_email text,
 ADD COLUMN IF NOT EXISTS meeting_state text CHECK (meeting_state IN ('confirmed','refunded')),
 ADD COLUMN IF NOT EXISTS meet_url text,
 ADD COLUMN IF NOT EXISTS invoice_balance_pence integer NOT NULL DEFAULT 0 CHECK (invoice_balance_pence BETWEEN 0 AND 9900),
 ADD COLUMN IF NOT EXISTS balance_invoice_id text UNIQUE,
 ADD COLUMN IF NOT EXISTS balance_invoiced_at timestamptz;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
   GRANT SELECT ON director.assessment_promotions TO mid_production_runtime;
   GRANT SELECT,INSERT ON director.assessment_project_credits TO mid_production_runtime;
 END IF;
END $$;
COMMIT;
