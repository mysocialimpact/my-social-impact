BEGIN;
-- The founder ledger shares fulfilment with customer orders and places no
-- orders in a Stripe account. Keep the agreed price and discount auditable.
ALTER TABLE director.assessment_orders
 DROP CONSTRAINT IF EXISTS assessment_orders_check4,
 DROP CONSTRAINT IF EXISTS assessment_orders_promotion_evidence,
 DROP CONSTRAINT IF EXISTS assessment_orders_founder_evidence,
 DROP CONSTRAINT assessment_orders_paid_evidence,
 ADD CONSTRAINT assessment_orders_promotion_evidence CHECK (
   stripe_account='founder-test' OR ((promo_code IS NULL) = (discount_pence = 0))
 ),
 ADD CONSTRAINT assessment_orders_paid_evidence CHECK (
   state<>'paid' OR stripe_intent_id IS NOT NULL OR stripe_account='founder-test' OR
   (bundle AND tier IN ('advanced','ultimate') AND amount_pence=0 AND credit_pence=list_pence AND credit_pence>0 AND discount_pence=0)
 ),
 ADD CONSTRAINT assessment_orders_founder_evidence CHECK (
   stripe_account<>'founder-test' OR (
     NOT livemode AND NOT msi_attribution AND state='paid' AND discount_pence=list_pence
     AND amount_pence=0 AND credit_pence=0 AND invoice_balance_pence=0
     AND promo_code IS NULL AND stripe_session_id IS NULL AND stripe_intent_id IS NULL
     AND meeting_at IS NULL
   )
 );
CREATE UNIQUE INDEX IF NOT EXISTS assessment_orders_founder_purchase
 ON director.assessment_orders(owner_id,report_id,(CASE WHEN bundle THEN 'bundle' ELSE framework END),tier)
 WHERE stripe_account='founder-test';
COMMIT;
