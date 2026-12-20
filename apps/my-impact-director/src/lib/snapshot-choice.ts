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
    free_perspective: FreePerspective | null;
  }>(
    "SELECT sha256,free_perspective FROM director.reports WHERE id=$1 FOR UPDATE",
    [reportId],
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
    const {
      rows: [usage],
    } = await client.query<{ used: number }>(
      "SELECT count(DISTINCT sha256)::int AS used FROM director.free_snapshot_choices WHERE owner_id=ANY($1::text[]) AND created_at>now()-interval '24 hours'",
      [owners],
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
    if (usage.used >= policy.freeReports && !benchmark)
      throw new AppError(
        429,
        "Your free snapshot allowance for the last 24 hours has been used. Your saved results are available in My Reports.",
        "REVIEW_ALLOWANCE",
      );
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
