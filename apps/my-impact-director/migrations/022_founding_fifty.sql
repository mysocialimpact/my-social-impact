UPDATE director.assessment_promotions
SET max_redemptions = 50
WHERE code = 'FOUNDING50'
  AND discount_pence = 5000
  AND eligibility = 'first_human_purchase'
  AND max_redemptions = 20;
