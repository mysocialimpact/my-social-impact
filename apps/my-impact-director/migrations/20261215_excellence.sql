BEGIN;
DO $$
BEGIN
  IF current_database() NOT IN ('my_impact_director', 'my_impact_director_validation', 'mid_browser_synthetic')
     OR to_regclass('director.users') IS NULL THEN
    RAISE EXCEPTION 'Select the My Impact Director database before applying this migration';
  END IF;
END $$;
CREATE SCHEMA IF NOT EXISTS mid_excellence;
REVOKE ALL ON SCHEMA mid_excellence FROM PUBLIC;
SET LOCAL search_path TO mid_excellence, pg_catalog, pg_temp;


CREATE TABLE IF NOT EXISTS organisations (
  id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
  organisation_type TEXT NOT NULL DEFAULT 'organisation',
  country TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', website TEXT NOT NULL DEFAULT '',
  bcorp_status TEXT NOT NULL DEFAULT '', data_status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), deleted_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS contacts (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name TEXT NOT NULL, email TEXT NOT NULL, whatsapp TEXT NOT NULL DEFAULT '', job_title TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS contact_profiles (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, first_name TEXT NOT NULL DEFAULT '', full_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS contact_organisations (
  contact_profile_id TEXT NOT NULL REFERENCES contact_profiles(id) ON DELETE CASCADE,
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL DEFAULT 'member', created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (contact_profile_id, organisation_id)
);
CREATE TABLE IF NOT EXISTS newsletter_preferences (
  contact_profile_id TEXT PRIMARY KEY REFERENCES contact_profiles(id) ON DELETE CASCADE,
  subscribed BOOLEAN NOT NULL, consent_source TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'client', job_title TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '',
  newsletter_opt_in BOOLEAN NOT NULL DEFAULT false,
  contact_profile_id TEXT UNIQUE REFERENCES contact_profiles(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mid_account_links (
  mid_subject TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS organisation_members (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL DEFAULT 'member', created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, organisation_id)
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  active_context_type TEXT NOT NULL DEFAULT 'account',
  active_organisation_id TEXT REFERENCES organisations(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
  contact_profile_id TEXT REFERENCES contact_profiles(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(), source TEXT NOT NULL, status TEXT NOT NULL,
  overall_score DOUBLE PRECISION, maturity TEXT, assessment_version TEXT NOT NULL DEFAULT 'snapshot-v1',
  assessment_round_key TEXT NOT NULL DEFAULT 'initial', archived_at TIMESTAMPTZ, archive_reason TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS assessment_rounds (
  id TEXT PRIMARY KEY,
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('maturity','data')),
  round_key TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  authorised_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  UNIQUE (organisation_id, assessment_type, round_key)
);
CREATE TABLE IF NOT EXISTS account_assessment_drafts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL, answers JSONB NOT NULL, answered_count INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT 0, started_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  assessment_round_key TEXT NOT NULL DEFAULT 'initial',
  PRIMARY KEY (user_id, organisation_id)
);
CREATE TABLE IF NOT EXISTS responses (
  assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL, score INTEGER NOT NULL, PRIMARY KEY (assessment_id, question_id)
);
CREATE TABLE IF NOT EXISTS pillar_scores (
  assessment_id TEXT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  pillar TEXT NOT NULL, score DOUBLE PRECISION NOT NULL, PRIMARY KEY (assessment_id, pillar)
);
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY, assessment_id TEXT UNIQUE NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  title TEXT NOT NULL, generated_at TIMESTAMPTZ NOT NULL DEFAULT now(), version TEXT NOT NULL,
  source TEXT NOT NULL, commentary TEXT NOT NULL, recommendation TEXT NOT NULL, file_path TEXT NOT NULL DEFAULT '',
  share_version INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS assessment_archive_audit (
  assessment_id TEXT PRIMARY KEY REFERENCES assessments(id) ON DELETE RESTRICT,
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE RESTRICT,
  report_id TEXT REFERENCES reports(id) ON DELETE RESTRICT,
  prior_status TEXT NOT NULL,
  reason TEXT NOT NULL,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  archived_by TEXT NOT NULL,
  recovery_data JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE IF NOT EXISTS report_access_events (
  id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('link_request','engaged_view','meeting_click')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(), source TEXT NOT NULL DEFAULT 'email'
);
CREATE TABLE IF NOT EXISTS report_email_deliveries (
  id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  recipient_type TEXT NOT NULL CHECK (recipient_type IN ('respondent','msi')),
  recipient_email TEXT NOT NULL, status TEXT NOT NULL, provider_id TEXT NOT NULL DEFAULT '',
  last_error TEXT NOT NULL DEFAULT '', attempted_at TIMESTAMPTZ NOT NULL DEFAULT now(), sent_at TIMESTAMPTZ,
  UNIQUE (report_id, recipient_type)
);
CREATE TABLE IF NOT EXISTS restricted_notes (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  assessment_id TEXT REFERENCES assessments(id) ON DELETE SET NULL,
  body TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), source TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS lifecycle_events (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL, occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(), metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);
CREATE TABLE IF NOT EXISTS purpose_assessments (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_name TEXT NOT NULL, participant_role TEXT NOT NULL, participant_email TEXT NOT NULL,
  participant_contact_profile_id TEXT REFERENCES contact_profiles(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'draft', evidence_status TEXT NOT NULL DEFAULT 'not_started',
  self_assessment_score DOUBLE PRECISION, maturity TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), submitted_at TIMESTAMPTZ,
  UNIQUE (organisation_id, user_id)
);
CREATE TABLE IF NOT EXISTS purpose_responses (
  purpose_assessment_id TEXT NOT NULL REFERENCES purpose_assessments(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL, score INTEGER, comment TEXT NOT NULL DEFAULT '', answer TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (purpose_assessment_id, question_number)
);
CREATE TABLE IF NOT EXISTS purpose_evidence (
  id TEXT PRIMARY KEY, purpose_assessment_id TEXT NOT NULL REFERENCES purpose_assessments(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL, stored_name TEXT NOT NULL, mime_type TEXT NOT NULL, file_size INTEGER NOT NULL,
  category TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '', file_data BYTEA, uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS purpose_evidence_parts (
  purpose_assessment_id TEXT NOT NULL REFERENCES purpose_assessments(id) ON DELETE CASCADE,
  upload_id TEXT NOT NULL,
  part INTEGER NOT NULL CHECK (part BETWEEN 0 AND 7),
  contents BYTEA NOT NULL CHECK (octet_length(contents) BETWEEN 1 AND 2097152),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (purpose_assessment_id, upload_id, part)
);
CREATE TABLE IF NOT EXISTS data_assessments (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft', current_question INTEGER NOT NULL DEFAULT 1,
  self_assessment_score DOUBLE PRECISION, maturity TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), submitted_at TIMESTAMPTZ,
  assessment_round_key TEXT NOT NULL DEFAULT 'initial'
);
CREATE TABLE IF NOT EXISTS data_responses (
  data_assessment_id TEXT NOT NULL REFERENCES data_assessments(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL, score INTEGER, comment TEXT NOT NULL DEFAULT '', answer TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (data_assessment_id, question_number)
);
CREATE TABLE IF NOT EXISTS data_question_timings (
  data_assessment_id TEXT NOT NULL REFERENCES data_assessments(id) ON DELETE CASCADE,
  question_number INTEGER NOT NULL, elapsed_ms BIGINT NOT NULL DEFAULT 0, engaged_ms BIGINT NOT NULL DEFAULT 0,
  visit_count INTEGER NOT NULL DEFAULT 0, interruption_count INTEGER NOT NULL DEFAULT 0, anomaly_count INTEGER NOT NULL DEFAULT 0,
  first_started_at TIMESTAMPTZ, last_started_at TIMESTAMPTZ, updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (data_assessment_id, question_number)
);
CREATE TABLE IF NOT EXISTS organisation_pillars (
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  pillar TEXT NOT NULL CHECK (pillar IN ('purpose','leadership','data','delivery','communication')),
  active BOOLEAN NOT NULL DEFAULT false, activated_at TIMESTAMPTZ, activated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  PRIMARY KEY (organisation_id, pillar)
);
CREATE INDEX IF NOT EXISTS sessions_expiry_idx ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS assessments_organisation_idx ON assessments(organisation_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS lifecycle_organisation_idx ON lifecycle_events(organisation_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS report_access_events_report_idx ON report_access_events(report_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS data_assessments_organisation_idx ON data_assessments(organisation_id, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS assessment_rounds_one_open_idx ON assessment_rounds(organisation_id,assessment_type) WHERE status='open';
CREATE UNIQUE INDEX IF NOT EXISTS assessments_one_completion_per_round_idx
  ON assessments(organisation_id,contact_profile_id,assessment_version,assessment_round_key)
  WHERE status='completed' AND contact_profile_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS data_assessments_one_per_round_idx
  ON data_assessments(organisation_id,user_id,assessment_round_key);
CREATE TABLE IF NOT EXISTS account_context_events (
  id TEXT PRIMARY KEY, session_id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  context_type TEXT NOT NULL, organisation_id TEXT REFERENCES organisations(id) ON DELETE SET NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_context_events_user_idx ON account_context_events(user_id, occurred_at DESC);
CREATE TABLE IF NOT EXISTS organisation_invitations (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  email TEXT NOT NULL, invitee_name TEXT NOT NULL DEFAULT '', member_role TEXT NOT NULL DEFAULT 'member',
  token_hash TEXT NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'pending',
  invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ, accepted_by TEXT REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS organisation_invitations_org_idx ON organisation_invitations(organisation_id, created_at DESC);
CREATE TABLE IF NOT EXISTS adviser_client_relationships (
  adviser_organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  client_organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending', authorised_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), authorised_at TIMESTAMPTZ,
  PRIMARY KEY (adviser_organisation_id, client_organisation_id),
  CHECK (adviser_organisation_id <> client_organisation_id)
);

REVOKE ALL ON ALL TABLES IN SCHEMA mid_excellence FROM PUBLIC;
DO $$
DECLARE runtime text := CASE current_database()
  WHEN 'my_impact_director' THEN 'mid_production_runtime'
  ELSE 'mid_validation_runtime'
END;
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname=runtime) THEN
    RAISE EXCEPTION 'The existing MID runtime role is required';
  END IF;
  EXECUTE format('GRANT USAGE ON SCHEMA mid_excellence TO %I',runtime);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA mid_excellence TO %I',runtime);
END $$;
COMMIT;
