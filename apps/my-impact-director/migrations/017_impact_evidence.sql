BEGIN;
-- An explicit organisation reference can be shared by several verified account holders.
-- A membership alone does not identify the subject of a report (e.g. a funder's portfolio).
CREATE TABLE IF NOT EXISTS director.impact_members (
 account_id text PRIMARY KEY REFERENCES director.users(id) ON DELETE CASCADE,
 organisation_ref text NOT NULL CHECK (length(trim(organisation_ref)) > 0),
 evidence_ref text NOT NULL, verified_by text NOT NULL, verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS impact_members_org ON director.impact_members(organisation_ref);
CREATE TABLE IF NOT EXISTS director.impact_report_context (
 report_id uuid PRIMARY KEY REFERENCES director.reports(id) ON DELETE CASCADE,
 organisation_ref text NOT NULL, report_type text NOT NULL,
 country text, size_band text, evidence_ref text NOT NULL, verified_by text NOT NULL
);
CREATE TABLE IF NOT EXISTS director.impact_categories (
 organisation_ref text NOT NULL, sector text NOT NULL CHECK(sector IN ('Funders & Investors','NGOs & Charities','B Corps','Social Enterprises','Corporates & Brands')),
 basis text NOT NULL CHECK(basis IN ('Self-declared','Verified')), evidence_ref text NOT NULL, recorded_by text NOT NULL,
 PRIMARY KEY(organisation_ref,sector)
);
CREATE TABLE IF NOT EXISTS director.impact_permissions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 report_id uuid NOT NULL REFERENCES director.reports(id) ON DELETE CASCADE,
 actor_id text NOT NULL, scope text NOT NULL DEFAULT 'aggregate-research-and-benchmarking',
 version integer NOT NULL, granted boolean NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS impact_permissions_latest ON director.impact_permissions(report_id,id DESC);
CREATE TABLE IF NOT EXISTS director.impact_snapshots (
 measured_at timestamptz PRIMARY KEY DEFAULT now(), definition_version integer NOT NULL,
 measurements jsonb NOT NULL
);
CREATE TABLE IF NOT EXISTS director.impact_reviews (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, metric text NOT NULL,
 evidence text NOT NULL, limitation text NOT NULL, responsible text NOT NULL, next_action text NOT NULL,
 proposed_target integer CHECK(proposed_target>=0), baseline uuid REFERENCES director.reviews(id) ON DELETE SET NULL,
 follow_up uuid REFERENCES director.reviews(id) ON DELETE SET NULL, recorded_by text NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT now(), CHECK(baseline IS DISTINCT FROM follow_up OR baseline IS NULL)
);
CREATE TABLE IF NOT EXISTS director.impact_roadmap (
 id text PRIMARY KEY, name text NOT NULL, description text NOT NULL,
 status text NOT NULL CHECK(status IN ('Live','In development','Coming next','Exploring')),
 next_action text NOT NULL, target_date date, project_link text, updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO director.impact_roadmap(id,name,description,status,next_action) VALUES
 ('reviews','Free impact report reviews','A free account can submit a PDF for review.','Live','Monitor verified customer uptake.'),
 ('frameworks','Three assessment frameworks','Claims, management evidence and editorial design.','Live','Review feedback for each framework.'),
 ('library','Digital report library','Customers can revisit and search private reports.','Live','Monitor report access and retention.'),
 ('auth','Customer authentication','Verified sign-in and linked workspaces.','Live','Review account-linking feedback.'),
 ('openai','Direct OpenAI integration','The assessment pipeline calls the provider directly.','Live','Monitor assessment reliability.'),
 ('founder','Founder Dashboard and customer intelligence','Private provenance-aware customer directory and operations.','Live','Review unclassified activity.'),
 ('tiers','Advanced AI assessment tiers','Additional assessment tiers are being explored.','Exploring','Validate customer needs and costs.'),
 ('impact','Public Impact page','Publish verified measurements alongside their limitations.','In development','Verify the first production snapshot and release.'),
 ('benchmarks','Sector benchmarking','Comparable, consented assessment cohorts.','In development','Review cohort quality and disclosure risks.'),
 ('longitudinal','Longitudinal reporting improvements','Compare reporting evidence across follow-ups.','In development','Verify a comparable baseline and follow-up.'),
 ('sdg','SDG indicator and evidence mapping','Research relationships with recognised statistical standards.','Exploring','Map the scope of relevant indicators.'),
 ('sie','Social Impact Excellence integration','Explore continuous management of purpose, leadership, data, delivery and communications.','Coming next','Audit the existing platform, tools, permissions and data model before scoping integration.')
ON CONFLICT DO NOTHING;
REVOKE ALL ON director.impact_members,director.impact_report_context,director.impact_categories,director.impact_permissions,director.impact_snapshots,director.impact_reviews,director.impact_roadmap FROM PUBLIC;
COMMIT;
