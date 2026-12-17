BEGIN;
CREATE TABLE IF NOT EXISTS director.founding_50_launch (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  starts_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO director.founding_50_launch DEFAULT VALUES ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS director.founding_50_places (
  organisation_key text PRIMARY KEY,
  order_id uuid UNIQUE REFERENCES director.assessment_orders(id) ON DELETE SET NULL,
  place integer NOT NULL UNIQUE CHECK (place BETWEEN 1 AND 50),
  awarded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS director.publication_recipients (
  review_id uuid NOT NULL REFERENCES director.reviews(id) ON DELETE CASCADE,
  email text NOT NULL,
  nonce uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  ultimate boolean NOT NULL DEFAULT false,
  PRIMARY KEY (review_id,email)
);
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='director' AND table_name='paid_perspectives' AND column_name='archived_advanced'
  ) THEN
    ALTER TABLE director.paid_perspectives ADD COLUMN archived_advanced boolean NOT NULL DEFAULT false;
    UPDATE director.paid_perspectives a SET archived_advanced=true
    FROM director.assessment_orders o
    WHERE o.id=a.order_id AND o.tier='advanced' AND a.result IS NOT NULL
      AND (SELECT count(*)=3 FROM director.paid_perspectives p
        WHERE p.order_id=o.id AND p.result IS NOT NULL AND p.result->'quality' IS NULL);
  END IF;
END $$;
ALTER TABLE director.publication_links ADD COLUMN IF NOT EXISTS ultimate boolean NOT NULL DEFAULT false;
ALTER TABLE director.publication_links ADD COLUMN IF NOT EXISTS ultimate_publisher text;
ALTER TABLE director.publication_recipients ADD COLUMN IF NOT EXISTS ultimate_publisher text;
REVOKE ALL ON director.founding_50_launch,director.founding_50_places,director.publication_recipients FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
    GRANT SELECT ON director.founding_50_launch TO mid_production_runtime;
    GRANT SELECT,INSERT ON director.founding_50_places TO mid_production_runtime;
    GRANT SELECT,INSERT,UPDATE,DELETE ON director.publication_recipients TO mid_production_runtime;
  END IF;
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_validation_runtime') THEN
    GRANT SELECT ON director.founding_50_launch TO mid_validation_runtime;
    GRANT SELECT,INSERT ON director.founding_50_places TO mid_validation_runtime;
    GRANT SELECT,INSERT,UPDATE,DELETE ON director.publication_recipients TO mid_validation_runtime;
  END IF;
END $$;
COMMIT;
