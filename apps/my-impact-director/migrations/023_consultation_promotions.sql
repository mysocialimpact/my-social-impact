BEGIN;
CREATE TABLE IF NOT EXISTS director.consultation_promotions (
  code text PRIMARY KEY CHECK(code ~ '^[A-Z0-9_-]{3,32}$'),
  discount_pence int NOT NULL CHECK(discount_pence BETWEEN 1 AND 9900),
  max_redemptions int CHECK(max_redemptions > 0),
  eligibility text NOT NULL CHECK(eligibility IN ('any','first_human_purchase')),
  active boolean NOT NULL,
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  audience text CHECK(char_length(audience) BETWEEN 1 AND 80),
  CHECK(ends_at IS NULL OR ends_at > starts_at)
);
INSERT INTO director.consultation_promotions(code,discount_pence,max_redemptions,eligibility,active)
SELECT code,discount_pence,max_redemptions,eligibility,true FROM director.assessment_promotions WHERE code='FOUNDING50'
ON CONFLICT DO NOTHING;
INSERT INTO director.consultation_promotions(code,discount_pence,eligibility,active,audience)
SELECT code,5000,'any',true,audience FROM (VALUES
  ('CHARITY','Charities'),('BCORP','B Corps'),('SOCIAL','Social enterprises'),('STARTUP','Startups'),('NGO','NGOs'),
  ('UGNGO','Ugandan NGOs and charities'),('UGBCORP','Ugandan B Corps'),('UGSOCIAL','Ugandan social enterprises'),
  ('UGSTARTUP','Ugandan startups'),('UGCREATIVE','Ugandan creatives')
) AS categories(code,audience)
ON CONFLICT DO NOTHING;
ALTER TABLE director.assessment_orders ADD COLUMN IF NOT EXISTS consultation_promo_code text REFERENCES director.consultation_promotions(code);
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
    GRANT SELECT,INSERT,UPDATE ON director.consultation_promotions TO mid_production_runtime;
  END IF;
END $$;
COMMIT;
