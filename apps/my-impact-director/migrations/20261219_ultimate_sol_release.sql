BEGIN;
ALTER TABLE director.assessment_orders
 ADD COLUMN IF NOT EXISTS ai_budget_usd numeric(12,6) CHECK (ai_budget_usd > 0);
UPDATE director.commercial_policy
 SET settings=jsonb_set(settings::jsonb,'{ultimateModel}','"openai/gpt-6.1-sol"'::jsonb),
     revision=revision+1
 WHERE singleton AND settings::jsonb ? 'ultimateModel'
   AND settings->>'ultimateModel' IS DISTINCT FROM 'openai/gpt-6.1-sol';
DO $$ DECLARE role_name text;
BEGIN
 FOREACH role_name IN ARRAY ARRAY['mid_production_runtime','mid_validation_runtime'] LOOP
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=role_name) THEN
   EXECUTE format('GRANT SELECT(ai_budget_usd), UPDATE(ai_budget_usd) ON director.assessment_orders TO %I', role_name);
  END IF;
 END LOOP;
END $$;
COMMIT;
