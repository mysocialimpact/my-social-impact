BEGIN;
-- Stripe requires retries under an existing idempotency key to send identical
-- parameters. Only reservations made by the new checkout opt into MSI labels.
ALTER TABLE director.contributions ADD COLUMN IF NOT EXISTS msi_attribution boolean NOT NULL DEFAULT false;
ALTER TABLE director.assessment_orders ADD COLUMN IF NOT EXISTS msi_attribution boolean NOT NULL DEFAULT false;
COMMIT;
