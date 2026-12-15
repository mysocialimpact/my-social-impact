import { Pool, type PoolClient } from "pg";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { currentOrganisationStage } from "./founder-organisation";
import { commentaryFor, recommendationFor, scoreAssessment } from "./scoring";
import { slugify } from "./legacy-import";
import type { AccountContext, OrganisationJourneyState, OrganisationSummary, OrganisationType, PillarKey, ReportDetail } from "./models";
import { purposeMaturity, type PurposeAnswer, type PurposeWorkspace } from "./purpose";
import { dataMaturity, type DataAnswer, type DataTiming, type DataWorkspace } from "./data";
import { mergeSnapshotDrafts, validSnapshotAnswers, type SnapshotDraft } from "./snapshot-draft";
import { validateAssessmentRegistration } from "./registration";
import { organisationResults, type TeamAssessment } from "./organisation-results";

type Queryable = Pick<PoolClient, "query">;
type Row = Record<string, unknown>;

let pool: Pool | undefined;
let schemaPromise: Promise<void> | undefined;

function getPool() {
  const connectionString = process.env.SIE_FRESH_DATABASE_URL;
  if (process.env.NODE_ENV === "production" || !connectionString ||
      !/^postgresql:\/\/127\.0\.0\.1:55417\/sie_browser_synthetic$/.test(connectionString))
    throw new Error("Excellence integration is only available in the isolated browser rehearsal.");
  pool ??= new Pool({ connectionString, max: 5, idleTimeoutMillis: 20_000 });
  return pool;
}

export function diagnosticError(error: unknown): Record<string, unknown> {
  if (!(error instanceof Error)) return { value: String(error) };
  return { name: error.name, message: error.message, stack: error.stack || "" };
}

export function getDatabaseDiagnostics() {
  return {
    provider: "Neon PostgreSQL",
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    vercel: process.env.VERCEL ?? null,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    nodeEnv: process.env.NODE_ENV ?? null
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS mid_account_links (
  mid_subject TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE
);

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
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client', job_title TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '',
  newsletter_opt_in BOOLEAN NOT NULL DEFAULT false,
  contact_profile_id TEXT UNIQUE REFERENCES contact_profiles(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
ALTER TABLE organisations ADD COLUMN IF NOT EXISTS organisation_type TEXT NOT NULL DEFAULT 'organisation';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS active_context_type TEXT NOT NULL DEFAULT 'account';
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS active_organisation_id TEXT REFERENCES organisations(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS assessments (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
  contact_profile_id TEXT REFERENCES contact_profiles(id) ON DELETE SET NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(), source TEXT NOT NULL, status TEXT NOT NULL,
  overall_score DOUBLE PRECISION, maturity TEXT, assessment_version TEXT NOT NULL DEFAULT 'snapshot-v1'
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
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS assessment_round_key TEXT NOT NULL DEFAULT 'initial';
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;
ALTER TABLE assessments ADD COLUMN IF NOT EXISTS archive_reason TEXT NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS assessment_drafts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL, answers JSONB NOT NULL, answered_count INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT 0, started_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS account_assessment_drafts (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  request_id TEXT NOT NULL, answers JSONB NOT NULL, answered_count INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT 0, started_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, organisation_id)
);
ALTER TABLE account_assessment_drafts ADD COLUMN IF NOT EXISTS assessment_round_key TEXT NOT NULL DEFAULT 'initial';
INSERT INTO account_assessment_drafts (user_id,organisation_id,request_id,answers,answered_count,current_index,started_at,updated_at)
SELECT d.user_id,chosen.organisation_id,d.request_id,d.answers,d.answered_count,d.current_index,d.started_at,d.updated_at
FROM assessment_drafts d
JOIN LATERAL (SELECT om.organisation_id FROM organisation_members om WHERE om.user_id=d.user_id ORDER BY (om.member_role='owner') DESC,om.created_at LIMIT 1) chosen ON true
ON CONFLICT(user_id,organisation_id) DO NOTHING;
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
ALTER TABLE reports ADD COLUMN IF NOT EXISTS share_version INTEGER NOT NULL DEFAULT 1;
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
CREATE TABLE IF NOT EXISTS import_rows (
  id TEXT PRIMARY KEY, batch_id TEXT NOT NULL, row_number INTEGER NOT NULL,
  status TEXT NOT NULL, raw_json JSONB NOT NULL, imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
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
CREATE TABLE IF NOT EXISTS data_assessments (
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft', current_question INTEGER NOT NULL DEFAULT 1,
  self_assessment_score DOUBLE PRECISION, maturity TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), submitted_at TIMESTAMPTZ,
  UNIQUE (organisation_id, user_id)
);
ALTER TABLE data_assessments ADD COLUMN IF NOT EXISTS assessment_round_key TEXT NOT NULL DEFAULT 'initial';
ALTER TABLE data_assessments DROP CONSTRAINT IF EXISTS data_assessments_organisation_id_user_id_key;
INSERT INTO assessment_rounds (id,organisation_id,assessment_type,round_key,title,status,authorised_at)
SELECT 'maturity:' || o.id || ':initial',o.id,'maturity','initial','Initial Maturity Assessment','open',o.created_at
FROM organisations o ON CONFLICT (organisation_id,assessment_type,round_key) DO NOTHING;
INSERT INTO assessment_rounds (id,organisation_id,assessment_type,round_key,title,status,authorised_at)
SELECT 'data:' || o.id || ':initial',o.id,'data','initial','Initial Data Assessment','open',o.created_at
FROM organisations o ON CONFLICT (organisation_id,assessment_type,round_key) DO NOTHING;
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
CREATE INDEX IF NOT EXISTS assessment_drafts_updated_idx ON assessment_drafts(updated_at DESC);
CREATE INDEX IF NOT EXISTS lifecycle_organisation_idx ON lifecycle_events(organisation_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS report_access_events_report_idx ON report_access_events(report_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS data_assessments_organisation_idx ON data_assessments(organisation_id, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS assessment_rounds_one_open_idx ON assessment_rounds(organisation_id,assessment_type) WHERE status='open';
CREATE UNIQUE INDEX IF NOT EXISTS assessments_one_completion_per_round_idx
  ON assessments(organisation_id,contact_profile_id,assessment_version,assessment_round_key)
  WHERE status='completed' AND contact_profile_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS data_assessments_one_per_round_idx
  ON data_assessments(organisation_id,user_id,assessment_round_key);
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL, consumed_at TIMESTAMPTZ
);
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
`;

export async function createSchema() {
  schemaPromise ??= (async () => {
    // Refuse to initialise SIE against another application's database schema.
    const schema = await getPool().query<{ data_type: string }>("SELECT data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='organisations' AND column_name='id'");
    if (schema.rows[0] && schema.rows[0].data_type !== "text") throw new Error("SIE database configuration mismatch. Expected the existing SIE schema.");
    await getPool().query(SCHEMA);
  })().catch((error) => {
    schemaPromise = undefined;
    throw error;
  });
  await schemaPromise;
}

async function query<T extends Row = Row>(text: string, values: unknown[] = []) {
  await createSchema();
  return getPool().query<T>(text, values);
}

async function transaction<T>(work: (client: PoolClient) => Promise<T>) {
  await createSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function memberOrganisation(db: Queryable, userId: string, organisationId?: string | null) {
  const values = organisationId ? [userId, organisationId] : [userId];
  const clause = organisationId ? "AND om.organisation_id=$2" : "";
  return (await db.query<{ organisation_id: string; contact_profile_id: string | null }>(`
    SELECT om.organisation_id,u.contact_profile_id
    FROM organisation_members om JOIN users u ON u.id=om.user_id
    JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL
    WHERE om.user_id=$1 ${clause}
    ORDER BY (om.member_role='owner') DESC,om.created_at LIMIT 1`, values)).rows[0] || null;
}

type AssessmentRoundType = "maturity" | "data";

async function activeAssessmentRound(db: Queryable, organisationId: string, assessmentType: AssessmentRoundType) {
  const round = (await db.query<{ round_key: string }>(`SELECT round_key FROM assessment_rounds
    WHERE organisation_id=$1 AND assessment_type=$2 AND status='open'
    ORDER BY authorised_at DESC,id DESC LIMIT 1`, [organisationId, assessmentType])).rows[0];
  if (!round) throw new Error(`No authorised ${assessmentType} assessment round is currently open.`);
  return round.round_key;
}

export class AssessmentAlreadyCompletedError extends Error {
  readonly code = "ASSESSMENT_ALREADY_COMPLETED";
  constructor(readonly reportId: string | null, assessmentName: string) {
    super(`Your ${assessmentName} for this assessment round is already complete and locked.`);
    this.name = "AssessmentAlreadyCompletedError";
  }
}

async function ensureContactProfile(db: Queryable, rawEmail: string, fullName = "", now = new Date().toISOString()) {
  const email = rawEmail.trim().toLowerCase();
  if (!email.includes("@")) throw new Error("Enter a valid email address.");
  const cleanName = fullName.trim();
  const existing = await db.query<{ id: string; first_name: string; full_name: string }>("SELECT id,first_name,full_name FROM contact_profiles WHERE email=$1", [email]);
  if (existing.rows[0]) {
    if (cleanName && (!existing.rows[0].full_name || !existing.rows[0].first_name)) {
      await db.query("UPDATE contact_profiles SET full_name=CASE WHEN full_name='' THEN $1 ELSE full_name END, first_name=CASE WHEN first_name='' THEN $2 ELSE first_name END, updated_at=$3 WHERE id=$4", [cleanName, cleanName.split(/\s+/)[0], now, existing.rows[0].id]);
    }
    return existing.rows[0].id;
  }
  const id = randomUUID();
  await db.query("INSERT INTO contact_profiles (id,email,first_name,full_name,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$5)", [id, email, cleanName ? cleanName.split(/\s+/)[0] : "", cleanName, now]);
  return id;
}

function passwordHash(password: string, salt = randomBytes(16).toString("hex")) {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

function passwordMatches(password: string, stored: string) {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

async function uniqueOrganisationSlug(db: Queryable, name: string) {
  const base = slugify(name) || "organisation";
  let candidate = base;
  while ((await db.query("SELECT 1 FROM organisations WHERE slug=$1", [candidate])).rowCount) candidate = `${base}-${randomBytes(3).toString("hex")}`;
  return candidate;
}

async function registerClient(input: { name: string; email: string; organisation: string; accountType?: "individual" | "organisation"; password: string; jobTitle?: string; country?: string; newsletterOptIn?: boolean; assessmentEntry?: boolean }, connection?: PoolClient) {
  if (input.assessmentEntry) validateAssessmentRegistration(input);
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const accountType = input.accountType === "individual" ? "individual" : "organisation";
  const organisationName = accountType === "individual" ? `${name}’s account` : input.organisation.trim() || (input.assessmentEntry ? `${name}’s workspace` : "");
  if (!name || !email.includes("@") || !organisationName || input.password.length < 8) throw new Error("Complete all fields and use a password of at least 8 characters.");
  if (input.newsletterOptIn !== undefined && typeof input.newsletterOptIn !== "boolean") throw new Error("Invalid newsletter preference.");
  const now = new Date().toISOString();
  const organisationId = randomUUID();
  const userId = randomUUID();
  const sessionId = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();
  const insert = async (db: PoolClient) => {
    // Serialize registration for this email so concurrent retries cannot create duplicate accounts.
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`registration:${email}`]);
    if ((await db.query("SELECT 1 FROM users WHERE email=$1", [email])).rowCount) throw new Error("An account already exists for this email. Please log in instead.");
    const profileId = await ensureContactProfile(db, email, name, now);
    const slug = await uniqueOrganisationSlug(db, organisationName);
    await db.query("INSERT INTO organisations (id,slug,name,organisation_type,country,created_at) VALUES ($1,$2,$3,$4,$5,$6)", [organisationId, slug, organisationName, accountType, input.country?.trim() || "", now]);
    await db.query(`INSERT INTO assessment_rounds (id,organisation_id,assessment_type,round_key,title,status,authorised_at) VALUES
      ($1,$2,'maturity','initial','Initial Maturity Assessment','open',$3),
      ($4,$2,'data','initial','Initial Data Assessment','open',$3)`, [`maturity:${organisationId}:initial`, organisationId, now, `data:${organisationId}:initial`]);
    await db.query("INSERT INTO users (id,name,email,password_hash,role,job_title,country,newsletter_opt_in,contact_profile_id,created_at) VALUES ($1,$2,$3,$4,'client',$5,$6,$7,$8,$9)", [userId, name, email, passwordHash(input.password), input.jobTitle?.trim() || "", input.country?.trim() || "", Boolean(input.newsletterOptIn), profileId, now]);
    await db.query("INSERT INTO organisation_members (user_id,organisation_id,member_role,created_at) VALUES ($1,$2,'owner',$3)", [userId, organisationId, now]);
    await db.query("INSERT INTO contact_organisations (contact_profile_id,organisation_id,relationship,created_at) VALUES ($1,$2,'account-owner',$3)", [profileId, organisationId, now]);
    await db.query("INSERT INTO newsletter_preferences (contact_profile_id,subscribed,consent_source,updated_at) VALUES ($1,$2,'registration',$3)", [profileId, Boolean(input.newsletterOptIn), now]);
    await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,'account_created',$3,$4::jsonb)", [randomUUID(), organisationId, now, JSON.stringify({ userId, newsletterOptIn: Boolean(input.newsletterOptIn) })]);
    await db.query("INSERT INTO sessions (id,user_id,active_context_type,active_organisation_id,created_at,expires_at) VALUES ($1,$2,'account',$3,$4,$5)", [sessionId, userId, organisationId, now, expiresAt]);
    if (input.assessmentEntry) {
      await db.query("INSERT INTO account_assessment_drafts (user_id,organisation_id,request_id,answers,answered_count,current_index,started_at,updated_at) VALUES ($1,$2,$3,$4::jsonb,0,0,$5,$5)", [userId, organisationId, randomUUID(), JSON.stringify(Array(25).fill(null)), now]);
    }
  };
  if (connection) await insert(connection);
  else await transaction(insert);
  return { sessionId, userId, organisationId };
}

export async function authenticateClient(email: string, password: string) {
  const result = await query<{ id: string; password_hash: string; role: string }>("SELECT id,password_hash,role FROM users WHERE email=$1", [email.trim().toLowerCase()]);
  const user = result.rows[0];
  if (!user || !passwordMatches(password, user.password_hash)) throw new Error("Email or password is incorrect.");
  const sessionId = randomBytes(32).toString("hex");
  const now = new Date().toISOString();
  const membership = (await query<{ organisation_id: string }>("SELECT organisation_id FROM organisation_members WHERE user_id=$1 ORDER BY (member_role='owner') DESC,created_at LIMIT 1", [user.id])).rows[0];
  const contextType = ["founder", "admin"].includes(user.role) ? "founder" : "account";
  await query("INSERT INTO sessions (id,user_id,active_context_type,active_organisation_id,created_at,expires_at) VALUES ($1,$2,$3,$4,$5,$6)", [sessionId, user.id, contextType, membership?.organisation_id || null, now, new Date(Date.now() + 30 * 86400000).toISOString()]);
  return { sessionId, role: user.role, userId: user.id };
}

export async function issuePasswordReset(email: string) {
  return transaction(async db => {
    const user = (await db.query<{id:string;email:string}>("SELECT id,email FROM users WHERE email=$1", [email.trim().toLowerCase()])).rows[0];
    if (!user) return null;
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`reset:${user.id}`]);
    if ((await db.query("SELECT 1 FROM password_reset_tokens WHERE user_id=$1 AND created_at>now()-interval '1 minute'", [user.id])).rowCount) return null;
    const token=randomBytes(32).toString("hex");
    await db.query("INSERT INTO password_reset_tokens(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '30 minutes')", [createHash("sha256").update(token).digest("hex"),user.id]);
    return {token,email:user.email};
  });
}

export async function completePasswordReset(token:string,password:string) {
  if (!/^[a-f0-9]{64}$/.test(token)||password.length<8||password.length>256) throw new Error("Use a valid reset link and a password of 8–256 characters.");
  return transaction(async db => {
    const hash=createHash("sha256").update(token).digest("hex");
    const candidate=(await db.query<{user_id:string}>("SELECT user_id FROM password_reset_tokens WHERE token_hash=$1",[hash])).rows[0];
    if(!candidate)throw new Error("This reset link has expired or has already been used. Request a new one.");
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`reset:${candidate.user_id}`]);
    const reset=(await db.query<{user_id:string}>("SELECT user_id FROM password_reset_tokens WHERE token_hash=$1 AND expires_at>now() AND consumed_at IS NULL FOR UPDATE",[hash])).rows[0];
    if(!reset)throw new Error("This reset link has expired or has already been used. Request a new one.");
    await db.query("UPDATE users SET password_hash=$1 WHERE id=$2",[passwordHash(password),reset.user_id]);
    await db.query("UPDATE password_reset_tokens SET consumed_at=now() WHERE user_id=$1 AND consumed_at IS NULL",[reset.user_id]);
    await db.query("DELETE FROM sessions WHERE user_id=$1",[reset.user_id]);
  });
}

export async function getSessionUser(sessionId: string | undefined) {
  if (!sessionId) return null;
  const result = await query<{ id: string; session_id: string; name: string; email: string; role: string; job_title: string; country: string; newsletter_opt_in: boolean; active_context_type: "account" | "founder"; organisation_id: string | null; organisation_name: string | null; organisation_slug: string | null; organisation_type: OrganisationType | null; member_role: string | null }>(`
    SELECT u.id,u.name,u.email,u.role,u.job_title,u.country,u.newsletter_opt_in,
      s.id session_id,s.active_context_type,
      membership.organisation_id,membership.organisation_name,membership.organisation_slug,
      membership.organisation_type,membership.member_role
    FROM sessions s JOIN users u ON u.id=s.user_id
    LEFT JOIN LATERAL (
      SELECT o.id organisation_id,o.name organisation_name,o.slug organisation_slug,o.organisation_type,om.member_role
      FROM organisation_members om JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL
      WHERE om.user_id=u.id
      ORDER BY (om.organisation_id=s.active_organisation_id) DESC,(om.member_role='owner') DESC,om.created_at
      LIMIT 1
    ) membership ON true
    WHERE s.id=$1 AND s.expires_at>now()`, [sessionId]);
  return result.rows[0] || null;
}

export async function getAccountContexts(userId: string): Promise<AccountContext[]> {
  const user = (await query<{ role: string }>("SELECT role FROM users WHERE id=$1", [userId])).rows[0];
  if (!user) return [];
  const memberships = await query<{ id: string; name: string; slug: string; organisation_type: OrganisationType; member_role: string }>(`
    SELECT o.id,o.name,o.slug,o.organisation_type,om.member_role
    FROM organisation_members om JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL
    WHERE om.user_id=$1 ORDER BY (om.member_role='owner') DESC,o.name`, [userId]);
  const contexts: AccountContext[] = memberships.rows.map((row) => ({
    id: row.id, type: row.organisation_type, label: row.name, organisationId: row.id,
    organisationSlug: row.slug, memberRole: row.member_role
  }));
  if (["founder", "admin"].includes(user.role)) contexts.unshift({
    id: "founder", type: "founder", label: "Social Impact Excellence", organisationId: null,
    organisationSlug: null, memberRole: user.role === "founder" ? "Platform Founder" : "Platform Administrator"
  });
  return contexts;
}

export async function setActiveAccountContext(sessionId: string, contextId: string) {
  return transaction(async (db) => {
    const session = (await db.query<{ user_id: string; role: string }>("SELECT s.user_id,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=$1 AND s.expires_at>now() FOR UPDATE", [sessionId])).rows[0];
    if (!session) throw new Error("Your session has expired. Please log in again.");
    let contextType = "account";
    let organisationId: string | null = null;
    if (contextId === "founder") {
      if (!["founder", "admin"].includes(session.role)) throw new Error("Founder access is not available to this account.");
      contextType = "founder";
    } else {
      const membership = (await db.query<{ organisation_id: string }>("SELECT organisation_id FROM organisation_members WHERE user_id=$1 AND organisation_id=$2", [session.user_id, contextId])).rows[0];
      if (!membership) throw new Error("You do not have access to that account.");
      organisationId = membership.organisation_id;
    }
    await db.query("UPDATE sessions SET active_context_type=$1,active_organisation_id=$2 WHERE id=$3", [contextType, organisationId, sessionId]);
    await db.query("INSERT INTO account_context_events (id,session_id,user_id,context_type,organisation_id,occurred_at) VALUES ($1,$2,$3,$4,$5,now())", [randomUUID(), sessionId, session.user_id, contextType, organisationId]);
    return { type: contextType, organisationId, destination: contextType === "founder" ? "/founder" : "/excellence/dashboard" };
  });
}

export async function getOrganisationAccountDetails(userId: string, organisationId: string) {
  const membership = (await query<{ member_role: string }>("SELECT member_role FROM organisation_members WHERE user_id=$1 AND organisation_id=$2", [userId, organisationId])).rows[0];
  if (!membership) return null;
  const [organisation, members, invitations, relationships] = await Promise.all([
    query<{ id: string; name: string; slug: string; organisation_type: OrganisationType }>("SELECT id,name,slug,organisation_type FROM organisations WHERE id=$1 AND deleted_at IS NULL", [organisationId]),
    query<{ id: string; name: string; email: string; job_title: string; member_role: string }>("SELECT u.id,u.name,u.email,u.job_title,om.member_role FROM organisation_members om JOIN users u ON u.id=om.user_id WHERE om.organisation_id=$1 ORDER BY (om.member_role='owner') DESC,u.name", [organisationId]),
    membership.member_role === "owner" ? query<{ id: string; email: string; invitee_name: string; member_role: string; status: string; created_at: string; expires_at: string }>("SELECT id,email,invitee_name,member_role,status,created_at::text,expires_at::text FROM organisation_invitations WHERE organisation_id=$1 AND status='pending' AND expires_at>now() ORDER BY created_at DESC", [organisationId]) : Promise.resolve({ rows: [] }),
    query<{ id: string; name: string; slug: string; status: string }>(`SELECT client.id,client.name,client.slug,relationship.status
      FROM adviser_client_relationships relationship JOIN organisations client ON client.id=relationship.client_organisation_id AND client.deleted_at IS NULL
      WHERE relationship.adviser_organisation_id=$1 AND relationship.status='active' ORDER BY client.name`, [organisationId])
  ]);
  if (!organisation.rows[0]) return null;
  return { organisation: organisation.rows[0], membershipRole: membership.member_role, members: members.rows, invitations: invitations.rows, relationships: relationships.rows };
}

export async function createOrganisationInvitation(userId: string, organisationId: string, input: { name?: string; email: string; memberRole?: string }) {
  const email = input.email.trim().toLowerCase();
  const name = String(input.name || "").trim();
  const memberRole = input.memberRole === "owner" ? "owner" : "member";
  if (!email.includes("@")) throw new Error("Enter a valid email address.");
  return transaction(async (db) => {
    const owner = await db.query("SELECT 1 FROM organisation_members WHERE user_id=$1 AND organisation_id=$2 AND member_role='owner'", [userId, organisationId]);
    if (!owner.rowCount) throw new Error("Only an organisation owner can create colleague invitations.");
    const existingMember = await db.query("SELECT 1 FROM users u JOIN organisation_members om ON om.user_id=u.id WHERE om.organisation_id=$1 AND u.email=$2", [organisationId, email]);
    if (existingMember.rowCount) throw new Error("That person is already a member of this account.");
    await db.query("UPDATE organisation_invitations SET status='replaced' WHERE organisation_id=$1 AND email=$2 AND status='pending'", [organisationId, email]);
    const id = randomUUID();
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    await db.query("INSERT INTO organisation_invitations (id,organisation_id,email,invitee_name,member_role,token_hash,status,invited_by,created_at,expires_at) VALUES ($1,$2,$3,$4,$5,$6,'pending',$7,now(),now()+interval '14 days')", [id, organisationId, email, name, memberRole, tokenHash, userId]);
    return { id, token, email, expiresInDays: 14 };
  });
}

export async function cancelOrganisationInvitation(userId: string, organisationId: string, invitationId: string) {
  const result = await query(`UPDATE organisation_invitations i SET status='cancelled'
    WHERE i.id=$1 AND i.organisation_id=$2 AND i.status='pending'
      AND EXISTS(SELECT 1 FROM organisation_members om WHERE om.user_id=$3 AND om.organisation_id=i.organisation_id AND om.member_role='owner')`, [invitationId, organisationId, userId]);
  if (!result.rowCount) throw new Error("Invitation not found or you do not have permission to cancel it.");
}

export async function getOrganisationInvitation(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const hash = createHash("sha256").update(token).digest("hex");
  return (await query<{ id: string; organisation_id: string; organisation_name: string; email: string; invitee_name: string; member_role: string; expires_at: string }>(`SELECT i.id,i.organisation_id,o.name organisation_name,i.email,i.invitee_name,i.member_role,i.expires_at::text
    FROM organisation_invitations i JOIN organisations o ON o.id=i.organisation_id AND o.deleted_at IS NULL
    WHERE i.token_hash=$1 AND i.status='pending' AND i.expires_at>now()`, [hash])).rows[0] || null;
}

export async function acceptOrganisationInvitation(token: string, currentUserId: string | null, input: { name?: string; password?: string }) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("This invitation is invalid or has expired.");
  const hash = createHash("sha256").update(token).digest("hex");
  return transaction(async (db) => {
    const invitation = (await db.query<{ id: string; organisation_id: string; email: string; invitee_name: string; member_role: string }>("SELECT id,organisation_id,email,invitee_name,member_role FROM organisation_invitations WHERE token_hash=$1 AND status='pending' AND expires_at>now() FOR UPDATE", [hash])).rows[0];
    if (!invitation) throw new Error("This invitation is invalid or has expired.");
    let userId = currentUserId;
    let sessionId: string | null = null;
    if (userId) {
      const user = (await db.query<{ email: string }>("SELECT email FROM users WHERE id=$1", [userId])).rows[0];
      if (!user || user.email !== invitation.email) throw new Error(`This invitation is for ${invitation.email}. Log in with that email address.`);
    } else {
      const existing = (await db.query<{ id: string }>("SELECT id FROM users WHERE email=$1", [invitation.email])).rows[0];
      if (existing) throw new Error("An account already exists for this email. Log in first, then open the invitation link again.");
      const name = String(input.name || invitation.invitee_name).trim();
      const password = String(input.password || "");
      if (!name || password.length < 8 || password.length > 256) throw new Error("Enter your name and a password of at least 8 characters.");
      userId = randomUUID();
      const now = new Date().toISOString();
      const profileId = await ensureContactProfile(db, invitation.email, name, now);
      await db.query("INSERT INTO users (id,name,email,password_hash,role,newsletter_opt_in,contact_profile_id,created_at) VALUES ($1,$2,$3,$4,'client',false,$5,$6)", [userId, name, invitation.email, passwordHash(password), profileId, now]);
      await db.query("INSERT INTO newsletter_preferences (contact_profile_id,subscribed,consent_source,updated_at) VALUES ($1,false,'organisation-invitation',$2) ON CONFLICT(contact_profile_id) DO NOTHING", [profileId, now]);
      sessionId = randomBytes(32).toString("hex");
      await db.query("INSERT INTO sessions (id,user_id,active_context_type,active_organisation_id,created_at,expires_at) VALUES ($1,$2,'account',$3,$4,$5)", [sessionId, userId, invitation.organisation_id, now, new Date(Date.now() + 30 * 86400000).toISOString()]);
    }
    await db.query("INSERT INTO organisation_members (user_id,organisation_id,member_role,created_at) VALUES ($1,$2,$3,now()) ON CONFLICT(user_id,organisation_id) DO UPDATE SET member_role=EXCLUDED.member_role", [userId, invitation.organisation_id, invitation.member_role]);
    await db.query("INSERT INTO contact_organisations (contact_profile_id,organisation_id,relationship,created_at) SELECT contact_profile_id,$2,'invited-member',now() FROM users WHERE id=$1 ON CONFLICT DO NOTHING", [userId, invitation.organisation_id]);
    await db.query("UPDATE organisation_invitations SET status='accepted',accepted_at=now(),accepted_by=$1 WHERE id=$2", [userId, invitation.id]);
    return { userId, organisationId: invitation.organisation_id, sessionId };
  });
}

export async function deleteSession(sessionId: string | undefined) {
  if (sessionId) await query("DELETE FROM sessions WHERE id=$1", [sessionId]);
}

type AssessmentDraftRow = {
  request_id: string;
  answers: unknown;
  current_index: number;
  started_at: string;
  updated_at: string;
};

function assessmentDraftFromRow(row: AssessmentDraftRow | undefined): SnapshotDraft | null {
  if (!row || !validSnapshotAnswers(row.answers)) return null;
  return {
    requestId: row.request_id,
    route: "assessment",
    answers: row.answers,
    index: Math.max(0, Math.min(24, Number(row.current_index) || 0)),
    startedAt: new Date(row.started_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString()
  };
}

function maturityScope(userId: string, organisationId: string, roundKey: string) {
  return createHash("sha256").update(JSON.stringify([userId, organisationId, roundKey])).digest("hex");
}

export async function getMaturityScope(userId: string, organisationId: string | null) {
  await createSchema();
  const db = getPool();
  const member = await memberOrganisation(db, userId, organisationId);
  if (!member) throw new Error("Your account is not connected to an organisation.");
  return maturityScope(userId, member.organisation_id, await activeAssessmentRound(db, member.organisation_id, "maturity"));
}

export async function getAssessmentDraftForUser(userId: string, organisationId?: string | null): Promise<SnapshotDraft | null> {
  await createSchema();
  const db = getPool();
  const member = await memberOrganisation(db, userId, organisationId);
  if (!member) return null;
  const roundKey = await activeAssessmentRound(db, member.organisation_id, "maturity");
  const completed = await db.query(`SELECT 1 FROM assessments WHERE organisation_id=$1 AND contact_profile_id=$2
    AND assessment_version='snapshot-v1' AND assessment_round_key=$3 AND status='completed' LIMIT 1`,
  [member.organisation_id, member.contact_profile_id, roundKey]);
  if (completed.rowCount) return null;
  const result = await db.query<AssessmentDraftRow>("SELECT request_id,answers,current_index,started_at,updated_at FROM account_assessment_drafts WHERE user_id=$1 AND organisation_id=$2 AND assessment_round_key=$3", [userId, member.organisation_id, roundKey]);
  return assessmentDraftFromRow(result.rows[0]);
}

export async function saveAssessmentDraftForUser(userId: string, input: SnapshotDraft, organisationId?: string | null, scope?: string): Promise<SnapshotDraft> {
  if (!validSnapshotAnswers(input.answers)) throw new Error("Assessment progress is invalid.");
  if (typeof input.requestId !== "string" || !input.requestId || input.requestId.length > 100) throw new Error("Assessment progress is invalid.");
  const now = new Date();
  const started = new Date(input.startedAt);
  const updated = new Date(input.updatedAt || now.toISOString());
  const candidate: SnapshotDraft = {
    requestId: input.requestId,
    route: "assessment",
    answers: input.answers,
    index: Number.isInteger(input.index) ? Math.max(0, Math.min(24, input.index)) : 0,
    startedAt: Number.isFinite(started.getTime()) && started <= now ? started.toISOString() : now.toISOString(),
    updatedAt: Number.isFinite(updated.getTime()) && updated <= now ? updated.toISOString() : now.toISOString()
  };
  return transaction(async (db) => {
    const member = await memberOrganisation(db, userId, organisationId);
    if (!member) throw new Error("Your account is not connected to an organisation.");
    const roundKey = await activeAssessmentRound(db, member.organisation_id, "maturity");
    if (scope !== maturityScope(userId, member.organisation_id, roundKey)) throw new Error("Your assessment context has changed. Reopen the assessment before saving.");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`maturity:${member.organisation_id}:${userId}:${roundKey}`]);
    const completed = (await db.query<{ report_id: string | null }>(`SELECT r.id report_id FROM assessments a
      LEFT JOIN reports r ON r.assessment_id=a.id
      WHERE a.organisation_id=$1 AND a.contact_profile_id=$2 AND a.assessment_version='snapshot-v1'
        AND a.assessment_round_key=$3 AND a.status='completed' LIMIT 1`, [member.organisation_id, member.contact_profile_id, roundKey])).rows[0];
    if (completed) throw new AssessmentAlreadyCompletedError(completed.report_id, "Maturity Assessment");
    const existing = await db.query<AssessmentDraftRow>("SELECT request_id,answers,current_index,started_at,updated_at FROM account_assessment_drafts WHERE user_id=$1 AND organisation_id=$2 AND assessment_round_key=$3", [userId, member.organisation_id, roundKey]);
    const current = assessmentDraftFromRow(existing.rows[0]);
    const merged = mergeSnapshotDrafts(current ? [current, candidate] : [candidate])!;
    const answered = merged.answers.filter(answer => answer !== null).length;
    await db.query(`INSERT INTO account_assessment_drafts (user_id,organisation_id,request_id,answers,answered_count,current_index,started_at,updated_at,assessment_round_key)
      VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9)
      ON CONFLICT(user_id,organisation_id) DO UPDATE SET request_id=EXCLUDED.request_id,answers=EXCLUDED.answers,
      answered_count=EXCLUDED.answered_count,current_index=EXCLUDED.current_index,
      started_at=EXCLUDED.started_at,updated_at=EXCLUDED.updated_at,assessment_round_key=EXCLUDED.assessment_round_key`,
    [userId, member.organisation_id, merged.requestId, JSON.stringify(merged.answers), answered, merged.index, merged.startedAt, merged.updatedAt || now.toISOString(), roundKey]);
    return merged;
  });
}

export async function subscribeNewsletter(input: { firstName?: string; email: string }) {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) throw new Error("Enter a valid email address.");
  return transaction(async (db) => {
    const existing = await db.query<{ subscribed: boolean | null }>("SELECT np.subscribed FROM contact_profiles cp LEFT JOIN newsletter_preferences np ON np.contact_profile_id=cp.id WHERE cp.email=$1", [email]);
    const now = new Date().toISOString();
    const profileId = await ensureContactProfile(db, email, input.firstName?.trim() || "", now);
    await db.query("INSERT INTO newsletter_preferences (contact_profile_id,subscribed,consent_source,updated_at) VALUES ($1,true,'homepage',$2) ON CONFLICT(contact_profile_id) DO UPDATE SET subscribed=true,consent_source='homepage',updated_at=$2", [profileId, now]);
    await db.query("UPDATE users SET contact_profile_id=COALESCE(contact_profile_id,$1),newsletter_opt_in=true WHERE email=$2", [profileId, email]);
    return { alreadySubscribed: existing.rows[0]?.subscribed === true, contactProfileId: profileId };
  });
}

export async function createClientAssessmentForUser(userId: string, answers: number[], options: { requestId?: string; route?: "assessment" | "quick" | "guided"; startedAt?: string; organisationId?: string | null; scope?: string } = {}) {
  if (answers.length !== 25 || answers.some((answer) => !Number.isInteger(answer) || answer < 1 || answer > 5)) throw new Error("Complete all 25 questions before submitting your assessment.");
  const scored = scoreAssessment(answers);
  // Retry keys are scoped to the signed-in user and authorised round.
  let assessmentId: string = randomUUID();
  let reportId: string = randomUUID();
  let created = false;
  const now = new Date().toISOString();
  await transaction(async (db) => {
    const member = await memberOrganisation(db, userId, options.organisationId);
    if (!member) throw new Error("Your account is not connected to an organisation.");
    if (!member.contact_profile_id) throw new Error("Your account does not have a respondent identity.");
    const roundKey = await activeAssessmentRound(db, member.organisation_id, "maturity");
    if (options.scope !== maturityScope(userId, member.organisation_id, roundKey)) throw new Error("Your assessment context has changed. Reopen the assessment before saving.");
    if (options.requestId) assessmentId = createHash("sha256").update(`${userId}:${roundKey}:${options.requestId}`).digest("hex");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`maturity:${member.organisation_id}:${member.contact_profile_id}:snapshot-v1:${roundKey}`]);
    const existing = (await db.query<{ assessment_id: string; report_id: string }>(`SELECT a.id assessment_id,r.id report_id
      FROM assessments a JOIN reports r ON r.assessment_id=a.id
      WHERE a.organisation_id=$1 AND a.contact_profile_id=$2 AND a.assessment_version='snapshot-v1'
        AND a.assessment_round_key=$3 AND a.status='completed' LIMIT 1`, [member.organisation_id, member.contact_profile_id, roundKey])).rows[0];
    if (existing) {
      assessmentId = existing.assessment_id;
      reportId = existing.report_id;
      await db.query("DELETE FROM account_assessment_drafts WHERE user_id=$1 AND organisation_id=$2 AND assessment_round_key=$3", [userId, member.organisation_id, roundKey]);
      return;
    }
    await db.query("INSERT INTO assessments (id,organisation_id,contact_profile_id,submitted_at,source,status,overall_score,maturity,assessment_version,assessment_round_key) VALUES ($1,$2,$3,$4,'client-maturity-assessment','completed',$5,$6,'snapshot-v1',$7)", [assessmentId, member.organisation_id, member.contact_profile_id, now, scored.overall, scored.maturity, roundKey]);
    for (let i = 0; i < answers.length; i++) await db.query("INSERT INTO responses (assessment_id,question_id,score) VALUES ($1,$2,$3)", [assessmentId, i + 1, answers[i]]);
    for (const item of scored.pillarScores) await db.query("INSERT INTO pillar_scores (assessment_id,pillar,score) VALUES ($1,$2,$3)", [assessmentId, item.pillar, item.score]);
    await db.query("INSERT INTO reports (id,assessment_id,title,generated_at,version,source,commentary,recommendation) VALUES ($1,$2,'Social Impact Maturity Assessment',$3,'maturity-assessment-v1','Social Impact Maturity Assessment',$4,$5)", [reportId, assessmentId, now, commentaryFor(scored.overall, scored.pillarScores), recommendationFor(scored.pillarScores, scored.overall)]);
    await db.query("DELETE FROM account_assessment_drafts WHERE user_id=$1 AND organisation_id=$2 AND assessment_round_key=$3", [userId, member.organisation_id, roundKey]);
    if (options.startedAt) await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,'maturity_assessment_started',$3,$4::jsonb)", [randomUUID(), member.organisation_id, options.startedAt, JSON.stringify({ userId, route: "assessment", recordedOnCompletion: true })]);
    await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,'maturity_assessment_completed',$3,$4::jsonb)", [randomUUID(), member.organisation_id, now, JSON.stringify({ assessmentId, reportId, userId, route: "assessment", roundKey })]);
    created = true;
  });
  return { assessmentId, reportId, created, ...scored };
}

export async function getReport(id: string): Promise<ReportDetail | null> {
  const base = (await query(`SELECT r.id,r.title,r.generated_at,r.source,r.commentary,r.recommendation,a.id assessment_id,a.overall_score,a.maturity,o.name organisation_name,COALESCE(cp.full_name,c.name,'') contact_name FROM reports r JOIN assessments a ON a.id=r.assessment_id JOIN organisations o ON o.id=a.organisation_id LEFT JOIN contacts c ON c.id=a.contact_id LEFT JOIN contact_profiles cp ON cp.id=a.contact_profile_id WHERE (r.id=$1 OR a.id=$1) AND a.status<>'archived'`, [id])).rows[0];
  if (!base) return null;
  const pillars = await query<{ pillar: PillarKey; score: number }>("SELECT pillar,score FROM pillar_scores WHERE assessment_id=$1 ORDER BY pillar", [base.assessment_id]);
  const responseRows = await query<{ score: number }>("SELECT score FROM responses WHERE assessment_id=$1 ORDER BY question_id", [base.assessment_id]);
  const answers = responseRows.rows.map((item) => Number(item.score));
  const scored = answers.length === 25 ? scoreAssessment(answers) : { strengths: [], opportunities: [] };
  return { id: String(base.id), title: String(base.title), organisationName: String(base.organisation_name), contactName: String(base.contact_name), generatedAt: String(base.generated_at), source: String(base.source), overall: Number(base.overall_score), maturity: String(base.maturity), pillarScores: pillars.rows.map((p) => ({ pillar: p.pillar, score: Number(p.score) })), strengths: scored.strengths, opportunities: scored.opportunities, commentary: String(base.commentary), recommendation: String(base.recommendation).replace("complimentary beta review", "complimentary review") };
}

export type ReportDeliveryContext = {
  reportId: string;
  shareVersion: number;
  respondentName: string;
  respondentEmail: string;
  organisationName: string;
  overall: number;
  maturity: string;
  generatedAt: string;
};

export async function getReportDeliveryContext(reportId: string): Promise<ReportDeliveryContext | null> {
  const row = (await query<{
    report_id: string; share_version: number; respondent_name: string; respondent_email: string;
    organisation_name: string; overall_score: number; maturity: string; generated_at: string;
  }>(`SELECT r.id report_id,r.share_version,u.name respondent_name,u.email respondent_email,
      o.name organisation_name,a.overall_score,a.maturity,r.generated_at
    FROM reports r
    JOIN assessments a ON a.id=r.assessment_id
    JOIN organisations o ON o.id=a.organisation_id
    JOIN organisation_members om ON om.organisation_id=o.id
    JOIN users u ON u.id=om.user_id
    WHERE r.id=$1 AND a.status<>'archived'
    ORDER BY CASE WHEN u.contact_profile_id=a.contact_profile_id THEN 0 ELSE 1 END,om.created_at
    LIMIT 1`, [reportId])).rows[0];
  if (!row) return null;
  return {
    reportId: row.report_id,
    shareVersion: Number(row.share_version),
    respondentName: row.respondent_name,
    respondentEmail: row.respondent_email,
    organisationName: row.organisation_name,
    overall: Number(row.overall_score),
    maturity: row.maturity,
    generatedAt: String(row.generated_at)
  };
}

export async function getPublicReport(reportId: string, shareVersion: number) {
  const row = (await query<{ share_version: number }>("SELECT r.share_version FROM reports r JOIN assessments a ON a.id=r.assessment_id WHERE r.id=$1 AND a.status<>'archived'", [reportId])).rows[0];
  if (!row || Number(row.share_version) !== shareVersion) return null;
  return getReport(reportId);
}

export async function getReportShareVersion(reportId: string) {
  const row = (await query<{ share_version: number }>("SELECT r.share_version FROM reports r JOIN assessments a ON a.id=r.assessment_id WHERE r.id=$1 AND a.status<>'archived'", [reportId])).rows[0];
  return row ? Number(row.share_version) : null;
}

export async function recordReportAccess(reportId: string, eventType: "link_request" | "engaged_view" | "meeting_click", source = "email") {
  await query("INSERT INTO report_access_events (id,report_id,event_type,occurred_at,source) VALUES ($1,$2,$3,$4,$5)", [randomUUID(), reportId, eventType, new Date().toISOString(), source.slice(0, 80)]);
}

export async function reportEngagement(reportId: string) {
  const rows = await query<{ event_type: string; total: number; first_at: string | null; last_at: string | null }>(`SELECT event_type,COUNT(*)::int total,MIN(occurred_at) first_at,MAX(occurred_at) last_at
    FROM report_access_events WHERE report_id=$1 GROUP BY event_type`, [reportId]);
  const byType = new Map(rows.rows.map((row) => [row.event_type, row]));
  return {
    linkRequests: Number(byType.get("link_request")?.total || 0),
    engagedViews: Number(byType.get("engaged_view")?.total || 0),
    meetingClicks: Number(byType.get("meeting_click")?.total || 0),
    firstViewedAt: byType.get("engaged_view")?.first_at ? String(byType.get("engaged_view")!.first_at) : null,
    lastViewedAt: byType.get("engaged_view")?.last_at ? String(byType.get("engaged_view")!.last_at) : null
  };
}

export async function getReportEngagementSummaries() {
  const rows = await query<{
    report_id: string; organisation_name: string; generated_at: string; overall_score: number; maturity: string;
    link_requests: number; engaged_views: number; meeting_clicks: number; respondent_email: string; email_status: string;
  }>(`SELECT r.id report_id,o.name organisation_name,r.generated_at,a.overall_score,a.maturity,
      COUNT(e.id) FILTER (WHERE e.event_type='link_request')::int link_requests,
      COUNT(e.id) FILTER (WHERE e.event_type='engaged_view')::int engaged_views,
      COUNT(e.id) FILTER (WHERE e.event_type='meeting_click')::int meeting_clicks,
      COALESCE(cp.email,c.email,'') respondent_email,
      COALESCE(d.status,'not_sent') email_status
    FROM reports r
    JOIN assessments a ON a.id=r.assessment_id
    JOIN organisations o ON o.id=a.organisation_id
    LEFT JOIN contact_profiles cp ON cp.id=a.contact_profile_id
    LEFT JOIN contacts c ON c.id=a.contact_id
    LEFT JOIN report_access_events e ON e.report_id=r.id
    LEFT JOIN report_email_deliveries d ON d.report_id=r.id AND d.recipient_type='respondent'
    WHERE a.status<>'archived'
    GROUP BY r.id,o.name,r.generated_at,a.overall_score,a.maturity,cp.email,c.email,d.status
    ORDER BY r.generated_at DESC`);
  return rows.rows.map(row => ({
    reportId: row.report_id, organisationName: row.organisation_name, generatedAt: String(row.generated_at),
    overall: Number(row.overall_score), maturity: row.maturity, linkRequests: Number(row.link_requests),
    engagedViews: Number(row.engaged_views), meetingClicks: Number(row.meeting_clicks),
    respondentEmail: row.respondent_email, emailStatus: row.email_status
  }));
}

export async function reportEmailAlreadySent(reportId: string, recipientType: "respondent" | "msi") {
  const row = (await query<{ status: string }>("SELECT status FROM report_email_deliveries WHERE report_id=$1 AND recipient_type=$2", [reportId, recipientType])).rows[0];
  return row?.status === "sent";
}

export async function recordReportEmailDelivery(input: { reportId: string; recipientType: "respondent" | "msi"; recipientEmail: string; status: string; providerId?: string; error?: string }) {
  const now = new Date().toISOString();
  await query(`INSERT INTO report_email_deliveries (id,report_id,recipient_type,recipient_email,status,provider_id,last_error,attempted_at,sent_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CASE WHEN $5='sent' THEN $8::timestamptz ELSE NULL END)
    ON CONFLICT(report_id,recipient_type) DO UPDATE SET recipient_email=EXCLUDED.recipient_email,status=EXCLUDED.status,
      provider_id=EXCLUDED.provider_id,last_error=EXCLUDED.last_error,attempted_at=EXCLUDED.attempted_at,
      sent_at=CASE WHEN EXCLUDED.status='sent' THEN EXCLUDED.attempted_at ELSE report_email_deliveries.sent_at END`,
  [randomUUID(), input.reportId, input.recipientType, input.recipientEmail, input.status, input.providerId || "", (input.error || "").slice(0, 500), now]);
}

export async function getReportFilePath(id: string) {
  const row = (await query<{ file_path: string }>("SELECT file_path FROM reports WHERE id=$1", [id])).rows[0];
  return row?.file_path || "";
}

export async function setReportFilePath(id: string, filePath: string) {
  await query("UPDATE reports SET file_path=$1 WHERE id=$2", [filePath, id]);
}

export async function getAllReportIds() {
  return (await query<{ id: string }>("SELECT id FROM reports WHERE source='Legacy Migration Snapshot' ORDER BY generated_at")).rows;
}

export async function userCanAccessReport(userId: string, reportOrAssessmentId: string, organisationId?: string | null) {
  const result = await query(`SELECT 1 FROM reports r JOIN assessments a ON a.id=r.assessment_id
    JOIN organisations o ON o.id=a.organisation_id AND o.deleted_at IS NULL
    JOIN users u ON u.id=$1
    WHERE (r.id=$2 OR a.id=$2) AND a.status<>'archived' AND (
      (u.role IN ('founder','admin') AND $3::text IS NULL)
      OR ($3::text IS NOT NULL AND (
        (a.organisation_id=$3 AND EXISTS (
          SELECT 1 FROM organisation_members om
          WHERE om.user_id=u.id AND om.organisation_id=a.organisation_id
          AND (om.member_role='owner' OR a.contact_profile_id=u.contact_profile_id)
        ))
        OR EXISTS (
          SELECT 1 FROM organisation_members adviser_member
          JOIN organisations adviser ON adviser.id=adviser_member.organisation_id
            AND adviser.organisation_type='adviser' AND adviser.deleted_at IS NULL
          JOIN adviser_client_relationships relationship
            ON relationship.adviser_organisation_id=adviser.id
            AND relationship.client_organisation_id=a.organisation_id
            AND relationship.status='active'
          WHERE adviser_member.user_id=u.id AND adviser_member.organisation_id=$3
        )
      ))
    )`, [userId, reportOrAssessmentId, organisationId || null]);
  return Boolean(result.rowCount);
}

export async function getClientDashboard(userId: string, organisationId?: string | null) {
  const member = (await query<{ id: string; name: string; slug: string; organisation_type: OrganisationType; member_role: string; role: string }>(`SELECT o.id,o.name,o.slug,o.organisation_type,om.member_role,u.role
    FROM organisation_members om JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL JOIN users u ON u.id=om.user_id
    WHERE om.user_id=$1 ${organisationId ? "AND o.id=$2" : ""}
    ORDER BY (om.member_role='owner') DESC,om.created_at LIMIT 1`, organisationId ? [userId, organisationId] : [userId])).rows[0];
  if (!member) return null;
  const assessments = (await query<Record<string, string | number | null>>("SELECT a.*,r.id report_id FROM assessments a LEFT JOIN reports r ON r.assessment_id=a.id JOIN users u ON u.contact_profile_id=a.contact_profile_id WHERE a.organisation_id=$1 AND u.id=$2 AND a.status<>'archived' ORDER BY a.submitted_at DESC", [member.id, userId])).rows;
  const latestReportId = assessments.find((item) => item.report_id)?.report_id;
  const activePillars = (await query<{ pillar: PillarKey }>("SELECT pillar FROM organisation_pillars WHERE organisation_id=$1 AND active=true ORDER BY pillar", [member.id])).rows.map((item) => item.pillar);
  const canViewTeamDetails = member.member_role === 'owner' || ['founder','admin'].includes(member.role);
  const teamAssessments = await getOrganisationAssessments(member.id, canViewTeamDetails ? null : userId);
  const team = await getOrganisationTeam(member.id, canViewTeamDetails);
  return { organisation: member, assessments, teamAssessments, results: organisationResults(teamAssessments), canViewTeamDetails,
    latestReport: latestReportId ? await getReport(String(latestReportId)) : null, activePillars,
    team, journey: buildOrganisationJourneyState(member, team, activePillars) };
}

// Internal: callers must first establish membership or founder access.
async function getOrganisationAssessments(organisationId: string, reportViewerId: string | null = null): Promise<TeamAssessment[]> {
  return (await query<TeamAssessment>(`SELECT a.id,a.contact_profile_id "respondentId",COALESCE(NULLIF(cp.full_name,''),u.name) "respondentName",
    u.id "userId",a.submitted_at::text "submittedAt",a.status,a.assessment_version version,a.overall_score score,r.id "reportId",
    ($2::text IS NULL OR u.id=$2) "canViewReport",
    COALESCE((SELECT jsonb_agg(jsonb_build_object('questionId',response.question_id,'score',response.score) ORDER BY response.question_id)
      FROM responses response WHERE response.assessment_id=a.id),'[]'::jsonb) responses
    FROM assessments a JOIN users u ON u.contact_profile_id=a.contact_profile_id
    JOIN organisation_members om ON om.user_id=u.id AND om.organisation_id=a.organisation_id
    LEFT JOIN contact_profiles cp ON cp.id=a.contact_profile_id LEFT JOIN reports r ON r.assessment_id=a.id
    WHERE a.organisation_id=$1 AND a.status<>'archived' ORDER BY a.submitted_at DESC,a.id DESC`, [organisationId,reportViewerId])).rows;
}

export type OrganisationTeamMember = { id: string; name: string; email: string; memberRole: string; completedAt: string | null; inProgress: boolean };

// Called only after a server-side membership lookup or requireAdmin().
async function getOrganisationTeam(organisationId: string, includeEmail = true): Promise<OrganisationTeamMember[]> {
  return (await query<OrganisationTeamMember>(`SELECT * FROM (SELECT u.id,COALESCE(NULLIF(cp.full_name,''),u.name) name,CASE WHEN $2 THEN u.email ELSE '' END email,om.member_role "memberRole",
    (SELECT MAX(a.submitted_at)::text FROM assessments a WHERE a.organisation_id=om.organisation_id
      AND a.contact_profile_id=u.contact_profile_id AND a.status='completed' AND a.assessment_version='snapshot-v1') "completedAt",
    EXISTS(SELECT 1 FROM account_assessment_drafts d WHERE d.user_id=u.id AND d.organisation_id=om.organisation_id AND d.answered_count>0) "inProgress"
    FROM organisation_members om JOIN users u ON u.id=om.user_id LEFT JOIN contact_profiles cp ON cp.id=u.contact_profile_id
    WHERE om.organisation_id=$1
    UNION ALL
    SELECT cp.id,cp.full_name,CASE WHEN $2 THEN cp.email ELSE '' END,'expected-participant',NULL::text,false
    FROM contact_organisations co JOIN contact_profiles cp ON cp.id=co.contact_profile_id
    WHERE co.organisation_id=$1 AND co.relationship='expected-participant'
      AND NOT EXISTS(SELECT 1 FROM users u JOIN organisation_members om ON om.user_id=u.id WHERE u.contact_profile_id=cp.id AND om.organisation_id=co.organisation_id)
    ) team ORDER BY ("memberRole"='owner') DESC,("memberRole"='expected-participant'),name,id`, [organisationId,includeEmail])).rows;
}

function buildOrganisationJourneyState(
  organisation: { id: string; name: string; organisation_type: OrganisationType },
  team: OrganisationTeamMember[],
  activePillars: PillarKey[]
): OrganisationJourneyState {
  const completedResponses = team.filter((member) => Boolean(member.completedAt)).length;
  const expectedResponses = team.length;
  return {
    organisationId: organisation.id,
    organisationName: organisation.name,
    organisationType: organisation.organisation_type,
    completedResponses,
    expectedResponses,
    completionPercent: expectedResponses ? Math.round((completedResponses / expectedResponses) * 100) : 0,
    outstandingParticipants: team.filter((member) => !member.completedAt).map((member) => ({
      name: member.name,
      kind: member.memberRole === "expected-participant" ? "expected-participant" : "registered-member"
    })),
    activePillars
  };
}

export async function getOrganisationJourneyState(userId: string, organisationId?: string | null): Promise<OrganisationJourneyState | null> {
  const organisation = (await query<{ id: string; name: string; organisation_type: OrganisationType }>(`SELECT o.id,o.name,o.organisation_type
    FROM organisation_members om JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL
    WHERE om.user_id=$1 ${organisationId ? "AND o.id=$2" : ""}
    ORDER BY (om.member_role='owner') DESC,om.created_at LIMIT 1`, organisationId ? [userId, organisationId] : [userId])).rows[0];
  if (!organisation) return null;
  const [team, activePillars] = await Promise.all([
    getOrganisationTeam(organisation.id, false),
    query<{ pillar: PillarKey }>("SELECT pillar FROM organisation_pillars WHERE organisation_id=$1 AND active=true ORDER BY pillar", [organisation.id])
  ]);
  return buildOrganisationJourneyState(organisation, team, activePillars.rows.map((item) => item.pillar));
}

export async function userHasCompletedSnapshot(userId: string, organisationId?: string | null) {
  const result = await query(`SELECT 1 FROM assessments a JOIN organisation_members om ON om.organisation_id=a.organisation_id JOIN users u ON u.id=om.user_id AND u.contact_profile_id=a.contact_profile_id WHERE om.user_id=$1 ${organisationId ? "AND a.organisation_id=$2" : ""} AND a.assessment_version='snapshot-v1' AND a.status='completed' LIMIT 1`, organisationId ? [userId, organisationId] : [userId]);
  return Boolean(result.rowCount);
}

export async function getCompletedSnapshotReportForCurrentRound(userId: string, organisationId?: string | null) {
  await createSchema();
  const db = getPool();
  const member = await memberOrganisation(db, userId, organisationId);
  if (!member?.contact_profile_id) return null;
  const roundKey = await activeAssessmentRound(db, member.organisation_id, "maturity");
  return (await db.query<{ report_id: string }>(`SELECT r.id report_id FROM assessments a JOIN reports r ON r.assessment_id=a.id
    WHERE a.organisation_id=$1 AND a.contact_profile_id=$2 AND a.assessment_version='snapshot-v1'
      AND a.assessment_round_key=$3 AND a.status='completed' LIMIT 1`, [member.organisation_id, member.contact_profile_id, roundKey])).rows[0]?.report_id || null;
}

export async function userHasActivePillar(userId: string, pillar: PillarKey, organisationId?: string | null) {
  const result = await query(`SELECT 1 FROM organisation_pillars op JOIN organisation_members om ON om.organisation_id=op.organisation_id WHERE om.user_id=$1 AND op.pillar=$2 ${organisationId ? "AND op.organisation_id=$3" : ""} AND op.active=true LIMIT 1`, organisationId ? [userId, pillar, organisationId] : [userId, pillar]);
  return Boolean(result.rowCount);
}

function emptyPurposeAnswers(): PurposeAnswer[] {
  return Array.from({ length: 25 }, (_, index) => ({ questionNumber: index + 1, score: null, comment: "", answer: "" }));
}

export async function getPurposeWorkspace(userId: string, organisationId?: string | null): Promise<PurposeWorkspace | null> {
  if (!await userHasActivePillar(userId, "purpose", organisationId)) return null;
  const member = (await query<{ organisation_id: string; organisation_name: string; name: string; job_title: string; email: string }>(`SELECT o.id organisation_id,o.name organisation_name,u.name,u.job_title,u.email FROM users u JOIN organisation_members om ON om.user_id=u.id JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL WHERE u.id=$1 ${organisationId ? "AND o.id=$2" : ""} ORDER BY (om.member_role='owner') DESC,om.created_at LIMIT 1`, organisationId ? [userId, organisationId] : [userId])).rows[0];
  if (!member) return null;
  const assessment = (await query("SELECT * FROM purpose_assessments WHERE organisation_id=$1 AND user_id=$2", [member.organisation_id, userId])).rows[0];
  if (!assessment) return { assessmentId: null, organisationName: member.organisation_name, participant: { name: member.name, role: member.job_title || "", email: member.email }, status: "not_started", evidenceStatus: "not_started", score: null, maturity: "", answers: emptyPurposeAnswers(), evidence: [], progress: 0 };
  const answers = emptyPurposeAnswers();
  const responseRows = await query<{ question_number: number; score: number | null; comment: string; answer: string }>("SELECT question_number,score,comment,answer FROM purpose_responses WHERE purpose_assessment_id=$1 ORDER BY question_number", [assessment.id]);
  for (const response of responseRows.rows) if (response.question_number >= 1 && response.question_number <= 25) answers[response.question_number - 1] = { questionNumber: response.question_number, score: response.score, comment: response.comment, answer: response.answer };
  const evidenceRows = await query<{ id: string; file_name: string; category: string; notes: string; file_size: number; uploaded_at: string }>("SELECT id,file_name,category,notes,file_size,uploaded_at FROM purpose_evidence WHERE purpose_assessment_id=$1 ORDER BY uploaded_at DESC", [assessment.id]);
  const evidence = evidenceRows.rows.map((item) => ({ id: item.id, fileName: item.file_name, category: item.category, notes: item.notes, size: Number(item.file_size), uploadedAt: String(item.uploaded_at) }));
  const status = String(assessment.status) as PurposeWorkspace["status"];
  const evidenceStatus = String(assessment.evidence_status) as PurposeWorkspace["evidenceStatus"];
  const answered = answers.filter((answer, index) => index < 20 ? answer.score !== null : Boolean(answer.answer.trim())).length;
  const progress = status === "complete" ? 100 : Math.min(80, Math.round((answered / 25) * 80)) + (evidence.length ? 10 : 0);
  return { assessmentId: String(assessment.id), organisationName: member.organisation_name, participant: { name: String(assessment.participant_name), role: String(assessment.participant_role), email: String(assessment.participant_email) }, status, evidenceStatus, score: assessment.self_assessment_score === null ? null : Number(assessment.self_assessment_score), maturity: String(assessment.maturity), answers, evidence, progress: Math.min(100, progress) };
}

export async function savePurposeAssessment(userId: string, input: { participant: { name: string; role: string; email: string }; answers: PurposeAnswer[]; submit?: boolean }, organisationId?: string | null) {
  if (!await userHasCompletedSnapshot(userId, organisationId)) throw new Error("Complete your Social Impact Maturity Assessment before beginning the Purpose assessment.");
  if (!await userHasActivePillar(userId, "purpose", organisationId)) throw new Error("Purpose is not currently active in your programme.");
  const participant = { name: input.participant.name.trim(), role: input.participant.role.trim(), email: input.participant.email.trim().toLowerCase() };
  if (!participant.name || !participant.role || !participant.email.includes("@")) throw new Error("Enter your name, role and a valid email address.");
  if (!Array.isArray(input.answers) || input.answers.length !== 25) throw new Error("The Purpose assessment response is incomplete.");
  const answers = input.answers.map((answer, index) => ({ questionNumber: index + 1, score: answer.score == null ? null : Number(answer.score), comment: String(answer.comment || "").trim(), answer: String(answer.answer || "").trim() }));
  if (answers.slice(0, 20).some((answer) => answer.score !== null && (!Number.isInteger(answer.score) || answer.score < 1 || answer.score > 5))) throw new Error("Purpose maturity scores must be between one and five.");
  if (input.submit && answers.slice(0, 20).some((answer) => answer.score === null)) throw new Error("Answer all 20 maturity questions before submitting.");
  if (input.submit && answers.slice(20).some((answer) => !answer.answer)) throw new Error("Answer all five reflection questions before submitting.");
  const now = new Date().toISOString();
  await transaction(async (db) => {
    const member = await memberOrganisation(db, userId, organisationId);
    if (!member) throw new Error("Your account is not connected to an organisation.");
    const existing = (await db.query<{ id: string; status: string }>("SELECT id,status FROM purpose_assessments WHERE organisation_id=$1 AND user_id=$2", [member.organisation_id, userId])).rows[0];
    const assessmentId = existing?.id || randomUUID();
    const score = input.submit ? Number((answers.slice(0, 20).reduce((total, answer) => total + Number(answer.score), 0) / 20).toFixed(1)) : null;
    const profileId = await ensureContactProfile(db, participant.email, participant.name, now);
    await db.query("INSERT INTO contact_organisations (contact_profile_id,organisation_id,relationship,created_at) VALUES ($1,$2,'purpose-participant',$3) ON CONFLICT DO NOTHING", [profileId, member.organisation_id, now]);
    if (existing) await db.query("UPDATE purpose_assessments SET participant_name=$1,participant_role=$2,participant_email=$3,participant_contact_profile_id=$4,status=$5,self_assessment_score=COALESCE($6,self_assessment_score),maturity=CASE WHEN $7<>'' THEN $7 ELSE maturity END,updated_at=$8,submitted_at=CASE WHEN $9 THEN $8 ELSE submitted_at END WHERE id=$10", [participant.name, participant.role, participant.email, profileId, input.submit ? existing.status === "complete" ? "complete" : "assessment_complete" : existing.status, score, score === null ? "" : purposeMaturity(score), now, Boolean(input.submit), assessmentId]);
    else await db.query("INSERT INTO purpose_assessments (id,organisation_id,user_id,participant_name,participant_role,participant_email,participant_contact_profile_id,status,evidence_status,self_assessment_score,maturity,created_at,updated_at,submitted_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'not_started',$9,$10,$11,$11,$12)", [assessmentId, member.organisation_id, userId, participant.name, participant.role, participant.email, profileId, input.submit ? "assessment_complete" : "draft", score, score === null ? "" : purposeMaturity(score), now, input.submit ? now : null]);
    for (const answer of answers) await db.query("INSERT INTO purpose_responses (purpose_assessment_id,question_number,score,comment,answer,updated_at) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(purpose_assessment_id,question_number) DO UPDATE SET score=EXCLUDED.score,comment=EXCLUDED.comment,answer=EXCLUDED.answer,updated_at=EXCLUDED.updated_at", [assessmentId, answer.questionNumber, answer.questionNumber <= 20 ? answer.score : null, answer.comment, answer.answer, now]);
    if (input.submit) await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,'purpose_assessment_completed',$3,$4::jsonb)", [randomUUID(), member.organisation_id, now, JSON.stringify({ purposeAssessmentId: assessmentId, userId, selfAssessmentScore: score })]);
  });
  return getPurposeWorkspace(userId, organisationId);
}

function emptyDataAnswers(): DataAnswer[] {
  return Array.from({ length: 25 }, (_, index) => ({ questionNumber: index + 1, score: null, comment: "", answer: "" }));
}

function emptyDataTimings(): DataTiming[] {
  return Array.from({ length: 25 }, (_, index) => ({ questionNumber: index + 1, elapsedMs: 0, engagedMs: 0, visitCount: 0, interruptionCount: 0, anomalyCount: 0 }));
}

export async function getDataWorkspace(userId: string, organisationId?: string | null): Promise<DataWorkspace | null> {
  if (!await userHasActivePillar(userId, "data", organisationId)) return null;
  const member = (await query<{ organisation_id: string; organisation_name: string; name: string; job_title: string; email: string }>(`SELECT o.id organisation_id,o.name organisation_name,u.name,u.job_title,u.email FROM users u JOIN organisation_members om ON om.user_id=u.id JOIN organisations o ON o.id=om.organisation_id AND o.deleted_at IS NULL WHERE u.id=$1 ${organisationId ? "AND o.id=$2" : ""} ORDER BY (om.member_role='owner') DESC,om.created_at LIMIT 1`, organisationId ? [userId, organisationId] : [userId])).rows[0];
  if (!member) return null;
  const respondent = { name: member.name, firstName: member.name.trim().split(/\s+/)[0] || "there", role: member.job_title || "", email: member.email };
  await createSchema();
  const roundKey = await activeAssessmentRound(getPool(), member.organisation_id, "data");
  const assessment = (await query("SELECT * FROM data_assessments WHERE organisation_id=$1 AND user_id=$2 AND assessment_round_key=$3", [member.organisation_id, userId, roundKey])).rows[0];
  if (!assessment) return { assessmentId: null, organisationName: member.organisation_name, respondent, status: "not_started", score: null, maturity: "", currentQuestion: 1, answers: emptyDataAnswers(), timings: emptyDataTimings(), progress: 0, submittedAt: null };
  const answers = emptyDataAnswers();
  const responseRows = await query<{ question_number: number; score: number | null; comment: string; answer: string }>("SELECT question_number,score,comment,answer FROM data_responses WHERE data_assessment_id=$1 ORDER BY question_number", [assessment.id]);
  for (const response of responseRows.rows) if (response.question_number >= 1 && response.question_number <= 25) answers[response.question_number - 1] = { questionNumber: response.question_number, score: response.score, comment: response.comment, answer: response.answer };
  const timings = emptyDataTimings();
  const timingRows = await query<{ question_number: number; elapsed_ms: number; engaged_ms: number; visit_count: number; interruption_count: number; anomaly_count: number }>("SELECT question_number,elapsed_ms,engaged_ms,visit_count,interruption_count,anomaly_count FROM data_question_timings WHERE data_assessment_id=$1 ORDER BY question_number", [assessment.id]);
  for (const item of timingRows.rows) if (item.question_number >= 1 && item.question_number <= 25) timings[item.question_number - 1] = { questionNumber: item.question_number, elapsedMs: Number(item.elapsed_ms), engagedMs: Number(item.engaged_ms), visitCount: Number(item.visit_count), interruptionCount: Number(item.interruption_count), anomalyCount: Number(item.anomaly_count) };
  const status = String(assessment.status) as DataWorkspace["status"];
  const answered = answers.filter((answer, index) => index < 20 ? answer.score !== null : Boolean(answer.answer.trim())).length;
  return {
    assessmentId: String(assessment.id), organisationName: member.organisation_name, respondent, status,
    score: assessment.self_assessment_score === null ? null : Number(assessment.self_assessment_score), maturity: String(assessment.maturity),
    currentQuestion: Math.max(1, Math.min(25, Number(assessment.current_question) || 1)), answers, timings,
    progress: status === "complete" ? 100 : Math.round((answered / 25) * 100), submittedAt: assessment.submitted_at ? String(assessment.submitted_at) : null
  };
}

export async function saveDataAssessment(userId: string, input: {
  answers: DataAnswer[];
  submit?: boolean;
  currentQuestion: number;
  timing?: { questionNumber: number; elapsedMs: number; engagedMs: number; interruptionCount: number; anomalyCount: number };
}, organisationId?: string | null) {
  if (!await userHasCompletedSnapshot(userId, organisationId)) throw new Error("Complete your Social Impact Maturity Assessment before beginning the Data assessment.");
  if (!await userHasActivePillar(userId, "data", organisationId)) throw new Error("Data is not currently active in your programme.");
  if (!Array.isArray(input.answers) || input.answers.length !== 25) throw new Error("The Data assessment response is incomplete.");
  const answers = input.answers.map((answer, index) => ({ questionNumber: index + 1, score: answer.score == null ? null : Number(answer.score), comment: String(answer.comment || "").trim(), answer: String(answer.answer || "").trim() }));
  if (answers.slice(0, 20).some((answer) => answer.score !== null && (!Number.isInteger(answer.score) || answer.score < 1 || answer.score > 5))) throw new Error("Data maturity scores must be between one and five.");
  if (input.submit && answers.slice(0, 20).some((answer) => answer.score === null)) throw new Error("Answer all 20 maturity questions before submitting.");
  if (input.submit && answers.slice(20).some((answer) => !answer.answer)) throw new Error("Answer all five reflection questions before submitting.");
  const currentQuestion = Math.max(1, Math.min(25, Math.round(Number(input.currentQuestion) || 1)));
  const timing = input.timing && Number.isInteger(Number(input.timing.questionNumber)) ? {
    questionNumber: Math.max(1, Math.min(25, Number(input.timing.questionNumber))),
    elapsedMs: Math.max(0, Math.min(86_400_000, Math.round(Number(input.timing.elapsedMs) || 0))),
    engagedMs: Math.max(0, Math.min(86_400_000, Math.round(Number(input.timing.engagedMs) || 0))),
    interruptionCount: Math.max(0, Math.min(10_000, Math.round(Number(input.timing.interruptionCount) || 0))),
    anomalyCount: Math.max(0, Math.min(100, Math.round(Number(input.timing.anomalyCount) || 0)))
  } : null;
  if (timing) timing.engagedMs = Math.min(timing.engagedMs, timing.elapsedMs);
  const now = new Date();
  const nowIso = now.toISOString();
  await transaction(async (db) => {
    const member = await memberOrganisation(db, userId, organisationId);
    if (!member) throw new Error("Your account is not connected to an organisation.");
    const roundKey = await activeAssessmentRound(db, member.organisation_id, "data");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [`data:${member.organisation_id}:${userId}:${roundKey}`]);
    const existing = (await db.query<{ id: string; status: string }>("SELECT id,status FROM data_assessments WHERE organisation_id=$1 AND user_id=$2 AND assessment_round_key=$3 FOR UPDATE", [member.organisation_id, userId, roundKey])).rows[0];
    if (existing?.status === "complete") return;
    const assessmentId = existing?.id || randomUUID();
    const score = input.submit ? Number((answers.slice(0, 20).reduce((total, answer) => total + Number(answer.score), 0) / 20).toFixed(1)) : null;
    if (existing) await db.query("UPDATE data_assessments SET status=CASE WHEN $1 THEN 'complete' ELSE status END,current_question=$2,self_assessment_score=COALESCE($3,self_assessment_score),maturity=CASE WHEN $4<>'' THEN $4 ELSE maturity END,updated_at=$5,submitted_at=CASE WHEN $1 AND submitted_at IS NULL THEN $5 ELSE submitted_at END WHERE id=$6", [Boolean(input.submit), currentQuestion, score, score === null ? "" : dataMaturity(score), nowIso, assessmentId]);
    else await db.query("INSERT INTO data_assessments (id,organisation_id,user_id,status,current_question,self_assessment_score,maturity,created_at,updated_at,submitted_at,assessment_round_key) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8,$9,$10)", [assessmentId, member.organisation_id, userId, input.submit ? "complete" : "draft", currentQuestion, score, score === null ? "" : dataMaturity(score), nowIso, input.submit ? nowIso : null, roundKey]);
    for (const answer of answers) await db.query("INSERT INTO data_responses (data_assessment_id,question_number,score,comment,answer,updated_at) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(data_assessment_id,question_number) DO UPDATE SET score=EXCLUDED.score,comment=EXCLUDED.comment,answer=EXCLUDED.answer,updated_at=EXCLUDED.updated_at", [assessmentId, answer.questionNumber, answer.questionNumber <= 20 ? answer.score : null, answer.comment, answer.answer, nowIso]);
    if (timing) {
      const startedAt = new Date(now.getTime() - timing.elapsedMs).toISOString();
      await db.query(`INSERT INTO data_question_timings (data_assessment_id,question_number,elapsed_ms,engaged_ms,visit_count,interruption_count,anomaly_count,first_started_at,last_started_at,updated_at)
        VALUES ($1,$2,$3,$4,1,$5,$6,$7,$7,$8)
        ON CONFLICT(data_assessment_id,question_number) DO UPDATE SET elapsed_ms=data_question_timings.elapsed_ms+EXCLUDED.elapsed_ms,
          engaged_ms=data_question_timings.engaged_ms+EXCLUDED.engaged_ms,visit_count=data_question_timings.visit_count+1,
          interruption_count=data_question_timings.interruption_count+EXCLUDED.interruption_count,
          anomaly_count=data_question_timings.anomaly_count+EXCLUDED.anomaly_count,last_started_at=EXCLUDED.last_started_at,updated_at=EXCLUDED.updated_at`,
      [assessmentId, timing.questionNumber, timing.elapsedMs, timing.engagedMs, timing.interruptionCount, timing.anomalyCount, startedAt, nowIso]);
    }
    if (input.submit) await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,'data_assessment_completed',$3,$4::jsonb)", [randomUUID(), member.organisation_id, nowIso, JSON.stringify({ dataAssessmentId: assessmentId, userId, selfAssessmentScore: score, roundKey })]);
  });
  return getDataWorkspace(userId, organisationId);
}

export async function addPurposeEvidence(userId: string, input: { fileName: string; storedName: string; mimeType: string; size: number; category: string; notes: string; fileData: Buffer }, organisationId?: string | null) {
  const workspace = await getPurposeWorkspace(userId, organisationId);
  if (!workspace?.assessmentId || !["assessment_complete", "complete"].includes(workspace.status)) throw new Error("Complete the Purpose assessment before adding evidence.");
  const id = randomUUID();
  const now = new Date().toISOString();
  await transaction(async (db) => {
    await db.query("INSERT INTO purpose_evidence (id,purpose_assessment_id,file_name,stored_name,mime_type,file_size,category,notes,file_data,uploaded_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [id, workspace.assessmentId, input.fileName, input.storedName, input.mimeType, input.size, input.category, input.notes, input.fileData, now]);
    await db.query("UPDATE purpose_assessments SET evidence_status='in_progress',updated_at=$1 WHERE id=$2", [now, workspace.assessmentId]);
  });
  return id;
}

export async function completePurposeEvidence(userId: string, organisationId?: string | null) {
  const workspace = await getPurposeWorkspace(userId, organisationId);
  if (!workspace?.assessmentId || !["assessment_complete", "complete"].includes(workspace.status)) throw new Error("Complete the Purpose assessment first.");
  const now = new Date().toISOString();
  await transaction(async (db) => {
    await db.query("UPDATE purpose_assessments SET status='complete',evidence_status='complete',updated_at=$1 WHERE id=$2", [now, workspace.assessmentId]);
    const organisation = (await db.query<{ organisation_id: string }>("SELECT organisation_id FROM purpose_assessments WHERE id=$1", [workspace.assessmentId])).rows[0];
    await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,'purpose_evidence_completed',$3,$4::jsonb)", [randomUUID(), organisation.organisation_id, now, JSON.stringify({ purposeAssessmentId: workspace.assessmentId, userId, evidenceCount: workspace.evidence.length })]);
  });
  return getPurposeWorkspace(userId, organisationId);
}

export async function getOrganisationSummaries(): Promise<OrganisationSummary[]> {
  const result = await query(`
    SELECT o.id,o.slug,o.name,o.organisation_type,o.country,o.city,o.bcorp_status,o.data_status,o.created_at,
      COALESCE((SELECT u2.name FROM organisation_members om2 JOIN users u2 ON u2.id=om2.user_id WHERE om2.organisation_id=o.id ORDER BY om2.created_at LIMIT 1),c.name,cp.full_name,'') contact_name,
      COALESCE((SELECT u3.email FROM organisation_members om3 JOIN users u3 ON u3.id=om3.user_id WHERE om3.organisation_id=o.id ORDER BY om3.created_at LIMIT 1),c.email,cp.email,'') contact_email,
      COUNT(DISTINCT a.id) FILTER (WHERE a.status<>'archived')::int assessment_count,
      COALESCE((SELECT a2.id FROM assessments a2 WHERE a2.organisation_id=o.id AND a2.status<>'archived' ORDER BY a2.submitted_at DESC LIMIT 1),'') latest_assessment_id,
      COALESCE(MAX(a.submitted_at),o.created_at) latest_date,
      COALESCE((SELECT a3.overall_score FROM assessments a3 WHERE a3.organisation_id=o.id AND a3.status='completed' ORDER BY a3.submitted_at DESC LIMIT 1),0) overall,
      COALESCE((SELECT a4.maturity FROM assessments a4 WHERE a4.organisation_id=o.id AND a4.status='completed' ORDER BY a4.submitted_at DESC LIMIT 1),'Needs review') maturity,
      COALESCE((SELECT MAX(le.occurred_at) FROM lifecycle_events le WHERE le.organisation_id=o.id),o.created_at) last_activity,
      COALESCE((SELECT array_agg(op.pillar ORDER BY op.pillar) FROM organisation_pillars op WHERE op.organisation_id=o.id AND op.active=true),ARRAY[]::text[]) active_pillars,
      COALESCE((SELECT pa.status FROM purpose_assessments pa WHERE pa.organisation_id=o.id ORDER BY pa.updated_at DESC LIMIT 1),'not_started') purpose_status
    FROM organisations o
    LEFT JOIN contacts c ON c.id=(SELECT c2.id FROM contacts c2 WHERE c2.organisation_id=o.id LIMIT 1)
    LEFT JOIN contact_profiles cp ON cp.id=(SELECT co.contact_profile_id FROM contact_organisations co WHERE co.organisation_id=o.id LIMIT 1)
    LEFT JOIN assessments a ON a.organisation_id=o.id AND a.status<>'archived'
    WHERE o.deleted_at IS NULL
    GROUP BY o.id,c.name,c.email,cp.full_name,cp.email ORDER BY last_activity DESC`);
  return result.rows.map((item) => {
    const purposeStatus = String(item.purpose_status);
    const overall = Number(item.overall);
    const activePillars = (item.active_pillars as PillarKey[]) || [];
    return { id: String(item.id), slug: String(item.slug), name: String(item.name), organisationType: String(item.organisation_type) as OrganisationType, country: String(item.country), city: String(item.city), bcorpStatus: String(item.bcorp_status), contactName: String(item.contact_name), contactEmail: String(item.contact_email), assessmentCount: Number(item.assessment_count), latestAssessmentId: String(item.latest_assessment_id), latestDate: String(item.latest_date), overall, maturity: String(item.maturity), dataStatus: String(item.data_status) as OrganisationSummary["dataStatus"], stage: currentOrganisationStage(overall, activePillars, purposeStatus), dateJoined: String(item.created_at), lastActivity: String(item.last_activity), activePillars, purposeStatus, purposeProgress: purposeStatus === "complete" ? 100 : purposeStatus === "assessment_complete" ? 80 : purposeStatus === "draft" ? 40 : 0 };
  });
}

export async function getDashboardMetrics() {
  const organisations = await getOrganisationSummaries();
  const completed = organisations.filter((item) => item.overall > 0);
  const pillarRows = await query<{ pillar: PillarKey; average: number }>("SELECT ps.pillar,AVG(ps.score) average FROM pillar_scores ps JOIN assessments a ON a.id=ps.assessment_id JOIN organisations o ON o.id=a.organisation_id WHERE a.status='completed' AND o.deleted_at IS NULL GROUP BY ps.pillar");
  return { totalAssessments: completed.reduce((sum, item) => sum + item.assessmentCount, 0), organisations: organisations.length, averageOverall: completed.length ? completed.reduce((sum, item) => sum + item.overall, 0) / completed.length : 0, bcorps: organisations.filter((item) => item.bcorpStatus.toLowerCase() === "yes").length, averagePurpose: Number(pillarRows.rows.find((item) => item.pillar === "purpose")?.average || 0), countries: new Set(organisations.map((item) => item.country).filter(Boolean)).size, sourceRows: Number((await query<{ count: string }>("SELECT COUNT(*) count FROM import_rows")).rows[0]?.count || 0) };
}

export async function getOrganisationBySlug(slug: string) {
  const organisation = (await getOrganisationSummaries()).find((item) => item.slug === slug);
  if (!organisation) return null;
  const [assessmentResult, purposeResult, dataResult, pillarResult, noteResult, userResult, relationshipResult] = await Promise.all([
    query<Row & {
      id: string; submitted_at: string; source: string; status: string; overall_score: number | null; maturity: string | null; respondent_name: string;
      assessment_version: string; report_id: string | null;
      responses: { questionId: number; score: number }[];
      pillarScores: { pillar: PillarKey; score: number }[];
    }>(`SELECT a.*,r.id report_id, COALESCE((SELECT cp.full_name FROM contact_profiles cp WHERE cp.id=a.contact_profile_id),(SELECT c.name FROM contacts c WHERE c.id=a.contact_id),\'Respondent not recorded\') respondent_name,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('questionId',response.question_id,'score',response.score) ORDER BY response.question_id) FROM responses response WHERE response.assessment_id=a.id),'[]'::jsonb) responses,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('pillar',ps.pillar,'score',ps.score) ORDER BY ps.pillar) FROM pillar_scores ps WHERE ps.assessment_id=a.id),'[]'::jsonb) "pillarScores"
      FROM assessments a LEFT JOIN reports r ON r.assessment_id=a.id
      WHERE a.organisation_id=$1 AND a.status<>'archived' ORDER BY a.submitted_at DESC`, [organisation.id]),
    query<Row & {
      id: string; user_id: string; participant_name: string; participant_role: string; participant_email: string;
      status: string; evidence_status: string; self_assessment_score: number | null; maturity: string;
      created_at: string; updated_at: string; submitted_at: string | null;
      responses: { questionNumber: number; score: number | null; comment: string; answer: string }[];
    }>(`SELECT pa.*,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('questionNumber',pr.question_number,'score',pr.score,'comment',pr.comment,'answer',pr.answer) ORDER BY pr.question_number) FROM purpose_responses pr WHERE pr.purpose_assessment_id=pa.id),'[]'::jsonb) responses
      FROM purpose_assessments pa WHERE pa.organisation_id=$1 ORDER BY pa.updated_at DESC`, [organisation.id]),
    query<Row & {
      id: string; user_id: string; respondent_name: string; respondent_email: string; status: string;
      current_question: number; self_assessment_score: number | null; maturity: string;
      created_at: string; updated_at: string; submitted_at: string | null;
      responses: { questionNumber: number; score: number | null; comment: string; answer: string }[];
      timings: { questionNumber: number; elapsedMs: number; engagedMs: number; visitCount: number; interruptionCount: number; anomalyCount: number }[];
    }>(`SELECT da.*,u.name respondent_name,u.email respondent_email,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('questionNumber',dr.question_number,'score',dr.score,'comment',dr.comment,'answer',dr.answer) ORDER BY dr.question_number) FROM data_responses dr WHERE dr.data_assessment_id=da.id),'[]'::jsonb) responses,
        COALESCE((SELECT jsonb_agg(jsonb_build_object('questionNumber',dt.question_number,'elapsedMs',dt.elapsed_ms,'engagedMs',dt.engaged_ms,'visitCount',dt.visit_count,'interruptionCount',dt.interruption_count,'anomalyCount',dt.anomaly_count) ORDER BY dt.question_number) FROM data_question_timings dt WHERE dt.data_assessment_id=da.id),'[]'::jsonb) timings
      FROM data_assessments da JOIN users u ON u.id=da.user_id
      WHERE da.organisation_id=$1 ORDER BY da.updated_at DESC`, [organisation.id]),
    query<Row & {
      pillar: PillarKey; active: boolean; activated_at: string | null; activated_by: string | null; activated_by_name: string; activated_by_email: string;
    }>(`SELECT op.pillar,op.active,op.activated_at,op.activated_by,
        COALESCE(u.name,'') activated_by_name,COALESCE(u.email,'') activated_by_email
      FROM organisation_pillars op LEFT JOIN users u ON u.id=op.activated_by
      WHERE op.organisation_id=$1 ORDER BY op.pillar`, [organisation.id]),
    query<{ body: string; created_at: string; source: string }>("SELECT body,created_at,source FROM restricted_notes WHERE organisation_id=$1 ORDER BY created_at DESC", [organisation.id]),
    query<{ id: string; name: string; email: string; job_title: string; role: string; member_role: string; created_at: string }>("SELECT u.id,u.name,u.email,u.job_title,u.role,om.member_role,u.created_at FROM users u JOIN organisation_members om ON om.user_id=u.id WHERE om.organisation_id=$1 ORDER BY (om.member_role='owner') DESC,u.created_at", [organisation.id]),
    query<{ adviser_name: string; adviser_slug: string; client_name: string; client_slug: string; status: string; authorised_at: string | null }>(`SELECT adviser.name adviser_name,adviser.slug adviser_slug,client.name client_name,client.slug client_slug,relationship.status,relationship.authorised_at::text
      FROM adviser_client_relationships relationship
      JOIN organisations adviser ON adviser.id=relationship.adviser_organisation_id
      JOIN organisations client ON client.id=relationship.client_organisation_id
      WHERE relationship.adviser_organisation_id=$1 OR relationship.client_organisation_id=$1
      ORDER BY relationship.created_at DESC`, [organisation.id])
  ]);
  const assessments = assessmentResult.rows;
  const purposeAssessments = purposeResult.rows;
  const dataAssessments = dataResult.rows;
  const pillarActivations = pillarResult.rows;
  const notes = noteResult.rows;
  const users = userResult.rows;
  const adviserRelationships = relationshipResult.rows;
  const teamAssessments = await getOrganisationAssessments(organisation.id);
  return { organisation, assessments, purposeAssessments, dataAssessments, pillarActivations, notes, users, adviserRelationships, team: await getOrganisationTeam(organisation.id), teamAssessments, results: organisationResults(teamAssessments) };
}

export async function setOrganisationPillar(organisationId: string, pillar: PillarKey, active: boolean, founderUserId: string) {
  return transaction(async (db) => {
    const organisation = (await db.query<{ name: string }>("SELECT name FROM organisations WHERE id=$1 AND deleted_at IS NULL FOR UPDATE", [organisationId])).rows[0];
    if (!organisation) throw new Error("Organisation not found.");
    const founder = (await db.query<{ role: string }>("SELECT role FROM users WHERE id=$1", [founderUserId])).rows[0];
    if (!founder || !["founder", "admin"].includes(founder.role)) throw new Error("Founder or admin access is required.");
    if (active) {
      const completed = await db.query("SELECT 1 FROM assessments WHERE organisation_id=$1 AND status='completed' LIMIT 1", [organisationId]);
      if (!completed.rowCount) throw new Error("Complete the Maturity Assessment before activating a pillar.");
    }
    const existing = (await db.query<{ active: boolean }>("SELECT active FROM organisation_pillars WHERE organisation_id=$1 AND pillar=$2 FOR UPDATE", [organisationId, pillar])).rows[0];
    if (existing?.active === active) return { changed: false, active, organisationName: organisation.name };
    const now = new Date().toISOString();
    await db.query(`INSERT INTO organisation_pillars (organisation_id,pillar,active,activated_at,activated_by)
      VALUES ($1,$2,$3,CASE WHEN $3 THEN $4::timestamptz ELSE NULL END,CASE WHEN $3 THEN $5 ELSE NULL END)
      ON CONFLICT(organisation_id,pillar) DO UPDATE SET active=EXCLUDED.active,
        activated_at=CASE WHEN EXCLUDED.active THEN EXCLUDED.activated_at ELSE organisation_pillars.activated_at END,
        activated_by=CASE WHEN EXCLUDED.active THEN EXCLUDED.activated_by ELSE organisation_pillars.activated_by END`, [organisationId, pillar, active, now, founderUserId]);
    await db.query("INSERT INTO lifecycle_events (id,organisation_id,event_type,occurred_at,metadata) VALUES ($1,$2,$3,$4,$5::jsonb)", [randomUUID(), organisationId, active ? "pillar_activated" : "pillar_deactivated", now, JSON.stringify({ pillar, founderUserId })]);
    return { changed: true, active, organisationName: organisation.name, occurredAt: now };
  });
}

export async function updateOrganisation(organisationId: string, input: { name: string; organisationType?: OrganisationType; country?: string; city?: string; website?: string }) {
  if (!input.name.trim()) throw new Error("Organisation name is required.");
  const organisationType = input.organisationType && ["individual", "organisation", "adviser"].includes(input.organisationType) ? input.organisationType : "organisation";
  await query("UPDATE organisations SET name=$1,organisation_type=$2,country=$3,city=$4,website=$5 WHERE id=$6 AND deleted_at IS NULL", [input.name.trim(), organisationType, input.country?.trim() || "", input.city?.trim() || "", input.website?.trim() || "", organisationId]);
}

export async function updateOrganisationUser(organisationId: string, userId: string, input: { name: string; email: string; jobTitle?: string }) {
  const email = input.email.trim().toLowerCase();
  if (!input.name.trim() || !email.includes("@")) throw new Error("Enter a name and valid email address.");
  await query("UPDATE users u SET name=$1,email=$2,job_title=$3 FROM organisation_members om WHERE u.id=$4 AND om.user_id=u.id AND om.organisation_id=$5", [input.name.trim(), email, input.jobTitle?.trim() || "", userId, organisationId]);
}

export async function softDeleteOrganisation(organisationId: string) {
  await transaction(async (db) => {
    await db.query("UPDATE organisations SET deleted_at=now() WHERE id=$1", [organisationId]);
    await db.query("DELETE FROM sessions WHERE user_id IN (SELECT user_id FROM organisation_members WHERE organisation_id=$1)", [organisationId]);
  });
}

export async function midSession(subject: string, sessionId: string, person: { email: string; name: string }) {
  await transaction(async (db) => {
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", ["mid-subject:" + subject]);
    const existing = (await db.query<{ user_id: string }>(
      "SELECT user_id FROM mid_account_links WHERE mid_subject=$1", [subject],
    )).rows[0];
    const name = person.name.trim() || "Impact Director member";
    const userId = existing?.user_id ?? (await registerClient({
      name,
      email: person.email,
      organisation: name + " workspace",
      password: randomBytes(32).toString("base64url"),
    }, db)).userId;
    if (!existing) await db.query("INSERT INTO mid_account_links VALUES($1,$2)", [subject,userId]);
    await db.query(`INSERT INTO sessions (id,user_id,active_context_type,active_organisation_id,created_at,expires_at)
      VALUES($1,$2,'account',NULL,now(),now()+interval '30 days')
      ON CONFLICT(id) DO UPDATE SET expires_at=EXCLUDED.expires_at WHERE sessions.user_id=EXCLUDED.user_id`,
      [sessionId,userId]);
  });
  return getSessionUser(sessionId);
}
