import { query, type PoolClient } from "./db";
import type { Identity } from "./auth";
import { readCommercialPolicy } from "./commercial-policy";
import type { Framework } from "./rubric";
import { AppError } from "./security";
import { FOUNDER_OWNER } from "./founder-policy";
import { pwcCohort } from "./pwc-impact-cohort";

export type FreePerspective = "claims" | "excellence";

export function freePerspectives(policy: {
  freeClaims: boolean;
  freeExcellence: boolean;
}): FreePerspective[] {
  // Old claims reservations are honoured separately, never offered on new reports.
  return policy.freeExcellence ? ["excellence"] : [];
}

export async function availableFreePerspectives(
  user: Identity,
  reportId: string,
): Promise<FreePerspective[]> {
  const known = await query<{ perspective: FreePerspective }>(
    `SELECT DISTINCT c.perspective FROM director.free_snapshot_choices c JOIN director.reports r ON r.sha256=c.sha256
     WHERE r.id=$1 AND c.owner_id=ANY($2::text[])`,
    [reportId, user.accessIds || [user.id]],
  );
  if (known.length) return known.length === 1 ? [known[0].perspective] : [];
  const policy = await readCommercialPolicy();
  return policy.freeReports ? freePerspectives(policy) : [];
}

// Only a verified founder using the normal PDF uploader can rehearse the
// customer journey. URL imports retain the benchmark authorisation check.
export function founderUpload(user: Identity) {
  return (
    user.id === FOUNDER_OWNER &&
    user.emailVerified &&
    (user.founder || user.founderInUserMode === true)
  );
}

export async function checkSnapshotCapacity(
  client: PoolClient,
  owners: string[],
  limit: number,
) {
  // Choices preserve the perspective across retries. Only published results
  // enter the durable ledger, which survives deletion. Include adopted guests.
  const {
    rows: [usage],
  } = await client.query<{ used: number; active: number }>(
    `
    WITH accessible AS (
      SELECT r.id,r.sha256,r.free_perspective FROM director.reports r
      WHERE r.owner_id=ANY($1::text[]) OR EXISTS (
        SELECT 1 FROM director.review_grants g JOIN director.reviews d ON d.id=g.review_id
        WHERE d.report_id=r.id AND g.owner_id=ANY($1::text[]))
    )
    SELECT (SELECT count(DISTINCT coalesce(a.sha256,c.report_id::text))::int
      FROM director.completed_reports c LEFT JOIN accessible a ON a.id=c.report_id
      WHERE (c.owner_id=ANY($1::text[]) OR a.id IS NOT NULL)
      AND c.completed_at>now()-interval '24 hours') AS used,
      (SELECT count(DISTINCT a.sha256)::int FROM accessible a JOIN director.reviews v
       ON v.report_id=a.id AND v.framework=a.free_perspective
       WHERE v.status IN ('queued','running') AND v.updated_at>now()-interval '1 hour'
       AND NOT EXISTS (SELECT 1 FROM director.completed_reports c WHERE c.report_id=a.id)) AS active`,
    [owners],
  );
  if (usage.used >= limit)
    throw new AppError(
      429,
      "You’ve used your free reviews for the last 24 hours. You can open your saved results now, or try again 24 hours after your earliest review in that period.",
      "REVIEW_ALLOWANCE",
    );
  if (usage.used + usage.active >= limit)
    throw new AppError(
      429,
      "Your other reviews are still in progress. Open My Progress to continue them. Only finished reviews count towards your allowance.",
      "REVIEWS_IN_PROGRESS",
      60,
    );
}

export async function reserveSnapshot(
  client: PoolClient,
  user: Identity,
  reportId: string,
  framework: Framework,
) {
  const upgrade = () =>
    new AppError(
      403,
      "A new Free Snapshot covers Social Impact Excellence. Premium reviews include all three perspectives.",
      "UPGRADE_REQUIRED",
    );
  if (framework === "report") throw upgrade();
  const {
    rows: [report],
  } = await client.query<{
    sha256: string;
    rehearsal: boolean;
    free_perspective: FreePerspective | null;
  }>(
    "SELECT sha256,free_perspective,(origin='founder' AND owner_id=$2 AND source_url IS NULL) AS rehearsal FROM director.reports WHERE id=$1 FOR UPDATE",
    [reportId, user.id],
  );
  if (!report) throw new AppError(404, "Report unavailable.");
  if (report.free_perspective && report.free_perspective !== framework)
    throw upgrade();
  await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    "snapshot-allowance:" + user.id,
  ]);
  const owners = user.accessIds?.length ? user.accessIds : [user.id];
  const { rows: choices } = await client.query<{
    perspective: FreePerspective;
  }>(
    "SELECT perspective FROM director.free_snapshot_choices WHERE owner_id=ANY($1::text[]) AND sha256=$2",
    [owners, report.sha256],
  );
  if (choices.some((choice) => choice.perspective !== framework))
    throw upgrade();
  if (!choices.length && !report.free_perspective) {
    const policy = await readCommercialPolicy(client);
    if (!freePerspectives(policy).includes(framework)) {
      throw new AppError(
        403,
        "This perspective is currently unavailable as a free snapshot.",
        "FREE_PERSPECTIVE_UNAVAILABLE",
      );
    }
    if (!policy.freeReports)
      throw new AppError(
        403,
        "Free reviews are paused. You can still open your saved results.",
        "FREE_PERSPECTIVE_UNAVAILABLE",
      );
    const benchmark =
      framework === "excellence" &&
      user.id === FOUNDER_OWNER &&
      user.founder &&
      user.emailVerified &&
      policy.freeReports > 0 &&
      (
        await client.query(
          `SELECT 1 FROM director.reports r JOIN director.reviews d ON d.report_id=r.id
         JOIN director.audit a ON a.resource_id=d.id::text
         WHERE r.id=$1 AND r.owner_id=$2 AND r.origin='founder' AND r.commercial_model='snapshot_v1'
         AND r.source_url=ANY($3::text[]) AND d.framework='document'
         AND a.actor_id=$2 AND a.action='pwc-public-benchmark-authorised'`,
          [reportId, FOUNDER_OWNER, pwcCohort.map((entry) => entry.source)],
        )
      ).rows.length > 0;
    if (!benchmark && !(report.rehearsal && founderUpload(user)))
      await checkSnapshotCapacity(client, owners, policy.freeReports);
  }
  if (!choices.length)
    await client.query(
      "INSERT INTO director.free_snapshot_choices(owner_id,sha256,perspective) VALUES($1,$2,$3)",
      [user.id, report.sha256, framework],
    );
  if (!report.free_perspective)
    await client.query(
      "UPDATE director.reports SET free_perspective=$2 WHERE id=$1",
      [reportId, framework],
    );
}

// Carry the original selection date into the verified account's daily allowance.
export async function adoptGuestChoices(
  c: PoolClient,
  accountId: string,
  guestIds: string[],
) {
  await c.query(
    `INSERT INTO director.free_snapshot_choices(owner_id,sha256,perspective,created_at)
     SELECT DISTINCT ON (s.sha256) $1,s.sha256,s.perspective,s.created_at
     FROM director.free_snapshot_choices s JOIN director.users u ON u.id=s.owner_id
     WHERE u.is_anonymous AND s.owner_id=ANY($2::text[]) ORDER BY s.sha256,s.created_at
     ON CONFLICT DO NOTHING`,
    [accountId, guestIds],
  );
}
