BEGIN;
CREATE TABLE IF NOT EXISTS director.review_invitations (
 nonce uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 review_id uuid NOT NULL REFERENCES director.reviews ON DELETE CASCADE,
 issuer_id text NOT NULL REFERENCES director.users,
 recipient text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 claimed_by text REFERENCES director.users,
 copy_id uuid REFERENCES director.reviews ON DELETE SET NULL,
 UNIQUE(review_id,recipient)
);
REVOKE ALL ON director.review_invitations FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_production_runtime') THEN
   GRANT SELECT,INSERT,UPDATE,DELETE ON director.review_invitations TO mid_production_runtime;
 END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='mid_validation_runtime') THEN
   GRANT SELECT,INSERT,UPDATE,DELETE ON director.review_invitations TO mid_validation_runtime;
 END IF;
END $$;
COMMIT;
