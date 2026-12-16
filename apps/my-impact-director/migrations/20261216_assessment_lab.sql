BEGIN;

CREATE TABLE IF NOT EXISTS director.lab_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  version text NOT NULL,
  organisation text NOT NULL DEFAULT '',
  pages integer CHECK(pages > 0),
  description text NOT NULL DEFAULT '',
  source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (title,version)
);
CREATE TABLE IF NOT EXISTS director.lab_configurations (
  id text PRIMARY KEY,
  revision text,
  environment text NOT NULL,
  config jsonb NOT NULL,
  first_verified_at timestamptz NOT NULL DEFAULT now(),
  last_verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS director.lab_experiments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES director.lab_documents(id),
  name text NOT NULL,
  kind text NOT NULL CHECK(kind IN ('external','historical','prototype','human')),
  state text NOT NULL CHECK(state IN ('proposed','approved','completed','failed','rejected','adopted')),
  data jsonb NOT NULL,
  native_order uuid UNIQUE,
  configuration_id text REFERENCES director.lab_configurations(id),
  approved_at timestamptz,
  approved_by text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lab_experiments_document ON director.lab_experiments(document_id,created_at DESC);

CREATE TABLE IF NOT EXISTS director.lab_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES director.lab_documents(id),
  experiment_id uuid REFERENCES director.lab_experiments(id),
  name text NOT NULL,
  kind text NOT NULL CHECK(kind IN ('original','dashboard','brief','rubric','results','evidence')),
  size integer CHECK(size > 0 AND size <= 50000000),
  bytes bytea,
  filename text,
  upload_token uuid,
  sha256 text,
  uploader text,
  upload_expires_at timestamptz,
  UNIQUE(document_id,name)
);
CREATE TABLE IF NOT EXISTS director.lab_asset_parts (
  asset_id uuid NOT NULL REFERENCES director.lab_assets(id) ON DELETE CASCADE,
  part integer NOT NULL CHECK(part >= 0),
  bytes bytea NOT NULL,
  PRIMARY KEY(asset_id,part)
);
CREATE TABLE IF NOT EXISTS director.lab_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id uuid NOT NULL REFERENCES director.lab_experiments(id),
  recorded_by text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lab_evaluations_experiment ON director.lab_evaluations(experiment_id,created_at DESC);
CREATE TABLE IF NOT EXISTS director.lab_journal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES director.lab_documents(id),
  experiment_id uuid REFERENCES director.lab_experiments(id),
  configuration_id text REFERENCES director.lab_configurations(id),
  recorded_by text,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS director.lab_scenarios (
  actor_id text PRIMARY KEY,
  inputs jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON director.lab_documents, director.lab_configurations, director.lab_experiments,
  director.lab_assets, director.lab_asset_parts, director.lab_evaluations, director.lab_journal, director.lab_scenarios FROM PUBLIC;
DO $$
DECLARE runtime text;
BEGIN
  runtime := CASE WHEN current_database()='my_impact_director' THEN 'mid_production_runtime' ELSE 'mid_validation_runtime' END;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=runtime) THEN
    EXECUTE format('GRANT SELECT, INSERT ON director.lab_documents,director.lab_evaluations,director.lab_journal TO %I',runtime);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON director.lab_configurations,director.lab_experiments,director.lab_assets,director.lab_scenarios TO %I',runtime);
    EXECUTE format('GRANT SELECT, INSERT, DELETE ON director.lab_asset_parts TO %I',runtime);
  END IF;
END $$;

INSERT INTO director.lab_documents(id,title,version,organisation,pages,description,source) VALUES
('3ee32e8f-d026-49ae-8a6f-1d082024d714','BoxWise Impact Report 2026','2026','BoxWise',36,
 'Reference document for the independent three-methodology comparison and engine simplification.',
 'BoxWise benchmarking briefs and the existing Founder workspace report')
ON CONFLICT DO NOTHING;

INSERT INTO director.lab_experiments(id,document_id,name,kind,state,data) VALUES
('aa45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','Quick ChatGPT assessment','external','completed',
 '{"provider":"OpenAI ChatGPT","elapsedSeconds":20,"approximateTime":true,"manual":false,"scores":{"overall":{"claims":55,"excellence":68,"report":72},"reportedCoverage":"Principle level","totalCriteria":65},"limitations":"Criterion-level results and model revision were not supplied. Cost was unmeasured.","provenance":"Founder-supplied BoxWise benchmark comparison."}'),
('ab45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','Independent full-rubric ChatGPT assessment','external','completed',
 '{"provider":"OpenAI ChatGPT","elapsedSeconds":420,"approximateTime":true,"manual":false,"reference":true,"scores":{"overall":{"claims":32.50,"excellence":61.25,"report":56.50},"scoredCriteria":65,"totalCriteria":65,"inspectedPages":36},"reportedAgreement":{"joint":64,"exact":45,"withinOne":63,"comparison":"Corrected Ultimate AI assessment"},"limitations":"Cost was unmeasured. Individual scores and page references require the underlying assessment artifact. Agreement describes concordance rather than independently verified accuracy.","provenance":"Founder-supplied BoxWise benchmark comparison."}'),
('ac45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','Corrected Ultimate AI assessment','historical','completed',
 '{"elapsedSeconds":1920,"approximateTime":true,"estimatedUsd":16.74,"calls":48,"manual":true,"scores":{"overall":{"claims":45,"excellence":65,"report":57.94},"scoredCriteria":64,"totalCriteria":65},"limitations":"Manual intervention was required. The USD figure is an estimate. The supplied comparison does not contain the individual criterion records.","provenance":"Founder-supplied BoxWise benchmark comparison. Historical record independent of the application usage ledger."}'),
('ad45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','Original failed Ultimate AI assessment','historical','failed',
 '{"failures":["Original Ultimate AI run failed before the corrected benchmark was produced."],"limitations":"The original failure output and its measurements are awaiting source import.","provenance":"Founder-supplied BoxWise benchmark comparison."}'),
('ae45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','Three-call structured assessment prototype','prototype','proposed',
 '{"provider":"OpenAI","model":"Advanced gpt-6.1-sol · Ultimate gpt-6-astra","reasoning":"Advanced medium · Ultimate high","expectedCalls":3,"estimatedUsd":2.85,"hypothesis":"One comprehensive structured request per methodology can match the full-rubric reference while reducing duplicated reasoning, queue wait and cost.","architecture":"Share extraction and evidence preparation. Launch one structured request per methodology in parallel. Assemble the unchanged deterministic results after validation.","evidencePreparation":"Keep physical page and passage IDs, report accessibility checks and the full design-page evidence used in the reference. Pack shared evidence once per methodology.","verification":"Validate schema, criterion IDs and completeness, scoring rules, source passages and physical pages deterministically. Recover only missing or invalid fields or affected criteria. Preserve completed methodologies.","acceptance":"Review BoxWise and a shorter fixture using the same rubric, document version and tier within each pair. Require 65/65 criteria accounted for, no invalid evidence, all pages represented for the design comparison, practice-ready recommendations and documented treatment of disagreements. Require recovery from an invalid response without repeating successful reasoning. Measure end-to-end and target under two minutes Advanced and under three minutes Ultimate.","limitations":"No timing forecast is verified. Cost assumptions for review are editable in Commercial modelling. Review the evidence and explicit USD estimate before approving any future provider use.","provenance":"Founder brief for the proposed isolated prototype."}')
ON CONFLICT DO NOTHING;

INSERT INTO director.lab_assets(id,document_id,experiment_id,name,kind) VALUES
('c3b23a4e-1988-4b47-8c43-3ab023e6c7fa','3ee32e8f-d026-49ae-8a6f-1d082024d714',null,'BoxWise Impact Report 2026.pdf','original'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7fb','3ee32e8f-d026-49ae-8a6f-1d082024d714',null,'BoxWise-Benchmark-Dashboard.html','dashboard'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7fc','3ee32e8f-d026-49ae-8a6f-1d082024d714',null,'BoxWise-Benchmark-Brief.pdf','brief'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7fd','3ee32e8f-d026-49ae-8a6f-1d082024d714',null,'My-Impact-Director-Production-Rubric.md','rubric'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7e1','3ee32e8f-d026-49ae-8a6f-1d082024d714','aa45f43e-b110-4c55-8689-9902f33c8bbc','Quick ChatGPT assessment','results'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7e2','3ee32e8f-d026-49ae-8a6f-1d082024d714','ab45f43e-b110-4c55-8689-9902f33c8bbc','Independent full-rubric ChatGPT assessment','results'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7e3','3ee32e8f-d026-49ae-8a6f-1d082024d714','ac45f43e-b110-4c55-8689-9902f33c8bbc','Corrected Ultimate AI assessment','results'),
('c3b23a4e-1988-4b47-8c43-3ab023e6c7e4','3ee32e8f-d026-49ae-8a6f-1d082024d714','ad45f43e-b110-4c55-8689-9902f33c8bbc','Original failed Ultimate AI assessment','results')
ON CONFLICT DO NOTHING;

-- Archive the existing Founder-owned original in place. An isolated database with no matching report keeps the pending asset record.
UPDATE director.lab_assets a SET bytes=r.file_bytes, size=octet_length(r.file_bytes), sha256=r.sha256, filename='2026-impact-report.pdf'
FROM director.reports r
WHERE a.id='c3b23a4e-1988-4b47-8c43-3ab023e6c7fa' AND a.bytes IS NULL
  AND r.id='decc2eb6-1ae0-4d12-b637-f7934fc249a0'
  AND r.sha256='310b2b77325b3526db0ad6bb9c1acb214e2f4ab71a76c738c531f784a09c677a'
  AND octet_length(r.file_bytes)=13812963
  AND EXISTS(SELECT 1 FROM director.assessment_orders o WHERE o.report_id=r.id AND o.owner_id=r.owner_id
    AND o.stripe_account='founder-test' AND o.state='paid');

INSERT INTO director.lab_journal(id,document_id,experiment_id,data) VALUES
('ca45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','ab45f43e-b110-4c55-8689-9902f33c8bbc',
 '{"kind":"Finding","title":"BoxWise independent reference","body":"The independent review scored 65 criteria and inspected 36 pages. It agreed exactly with corrected Ultimate on 45 of 64 jointly scored criteria and within one point on 63 of 64. Use disagreements to guide human calibration.","evidence":"Founder-supplied benchmark comparison. Original artifacts can be attached to this document."}'),
('cb45f43e-b110-4c55-8689-9902f33c8bbc','3ee32e8f-d026-49ae-8a6f-1d082024d714','ae45f43e-b110-4c55-8689-9902f33c8bbc',
 '{"kind":"Decision","title":"Evaluate simplification in isolation","body":"Keep the production pipeline and pricing in service while comparing a comprehensive request per methodology against the documented reference. Require explicit founder approval before any paid provider experiment.","evidence":"Assessment Engine Simplification brief."}')
ON CONFLICT DO NOTHING;

COMMIT;
