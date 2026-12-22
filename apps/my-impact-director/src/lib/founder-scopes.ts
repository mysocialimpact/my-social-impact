import { FOUNDER_OWNER, classifyAccount } from "./founder-policy";
import type { Identity } from "./auth";
import { query } from "./db";
// Historical customer labels predate explicit test screening. Only count a
// verified registration recorded by the screened registration path.
const accountClass = `CASE
 WHEN root.id='${FOUNDER_OWNER}' AND root.email_verified_at IS NOT NULL THEN 'founder'
 WHEN root.account_class='test' OR EXISTS(SELECT 1 FROM director.founder_followups fx WHERE fx.owner_id=root.id AND fx.source='test') THEN 'test'
 WHEN root.retired_at IS NULL AND root.account_class='customer' AND root.email_verified_at IS NOT NULL
 AND root.classification_reason='Verified registration' THEN 'customer'
 ELSE 'unclassified' END`;
export const accountScope = `WITH members AS (
 SELECT u.id,root.id AS account_id,${accountClass} AS class FROM director.users u
 JOIN director.users root ON root.id=coalesce(u.canonical_owner_id,u.id)
), accounts AS (
 SELECT m.account_id AS id,m.class,min(u.created_at) AS created_at,max(u.last_seen) AS last_seen
 FROM members m JOIN director.users u ON u.id=m.id WHERE NOT u.is_anonymous GROUP BY m.account_id,m.class
)`;
export function matchesScope(column: string, parameter: string) {
  return `(${parameter}='all' OR coalesce(${column},'unclassified')=${parameter} OR
   (${parameter}='uncertain' AND coalesce(${column},'unclassified') IN ('test','unclassified')))`;
}
export async function activityOrigin(user: Identity) {
  if (process.env.DIRECTOR_TEST_ACTIVITY === "true") return "test";
  if (
    user.id === FOUNDER_OWNER &&
    (user.founder || user.founderInUserMode) &&
    user.emailVerified
  )
    return "founder";
  if (classifyAccount(user).classification === "test") return "test";
  const [row] = await query<{ class: string }>(
    `${accountScope} SELECT class FROM members WHERE id=$1`,
    [user.id],
  );
  if (row?.class === "test") return "test";
  return user.emailVerified && row?.class === "customer"
    ? "customer"
    : "unclassified";
}
