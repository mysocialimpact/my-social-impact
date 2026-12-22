import type { Identity } from "./auth";
import type { PoolClient } from "./db";
import { randomUUID } from "node:crypto";
import { query, transaction } from "./db";
import { FOUNDER_OWNER, founderProof, classifyAccount } from "./founder-policy";
import { AppError } from "./security";

/** Only call with server-verified ownership, never a submitted profile field. */
export async function resolveVerifiedAccount(
  c: PoolClient,
  email: string,
  name = "",
  method = "email",
  principal?: string,
  provenOwner?: string,
) {
  email = email.trim().toLowerCase();
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    email,
  ]);
  const {
    rows: [linked],
  } = principal
    ? await c.query<{ owner_id: string }>(
        "SELECT owner_id FROM director.auth_principals WHERE auth_user_id=$1",
        [principal],
      )
    : await c.query<{ owner_id: string }>(
        `SELECT p.owner_id FROM director.auth_principals p JOIN director.auth_users u ON u.id=p.auth_user_id JOIN director.users root ON root.id=p.owner_id WHERE lower(u.email)=$1 AND u."emailVerified" AND root.retired_at IS NULL LIMIT 1`,
        [email],
      );
  const {
    rows: [address],
  } = await c.query<{ owner_id: string }>(
    "SELECT a.owner_id FROM director.verified_addresses a JOIN director.users u ON u.id=a.owner_id WHERE a.email=$1 AND u.retired_at IS NULL",
    [email],
  );
  const {
    rows: [existing],
  } = await c.query<{ id: string }>(
    "SELECT COALESCE(canonical_owner_id,id) AS id FROM director.users WHERE lower(email)=$1 AND email_verified_at IS NOT NULL AND NOT is_anonymous AND retired_at IS NULL ORDER BY created_at LIMIT 1",
    [email],
  );
  // Never adopt a merely claimed, unverified address. A verified provider ID
  // already linked by Better Auth remains stable, including Apple relay email.
  const id = founderProof(email, true)
    ? FOUNDER_OWNER
    : linked?.owner_id ||
      address?.owner_id ||
      existing?.id ||
      provenOwner ||
      "account_" + randomUUID();
  const classification =
    id === FOUNDER_OWNER
      ? "founder"
      : process.env.DIRECTOR_TEST_ACTIVITY === "true" ||
          classifyAccount({ id, email }).classification === "test"
        ? "test"
        : "customer";
  await c.query(
    `INSERT INTO director.users(id,email,name,email_verified_at,canonical_owner_id,account_class,last_auth_method,last_sign_in_at,classification_reason)
    VALUES($1,$2,$3,now(),$1,$4,$5,now(),'Verified registration') ON CONFLICT(id) DO UPDATE SET
    account_class=CASE WHEN users.account_class='unclassified' AND users.classification_reason='Password registration awaiting verification' AND lower(users.email)=$2 THEN excluded.account_class ELSE users.account_class END,
    classification_reason=CASE WHEN users.account_class='unclassified' AND users.classification_reason='Password registration awaiting verification' AND lower(users.email)=$2 THEN excluded.classification_reason ELSE users.classification_reason END,
    last_seen=now(),retired_at=NULL,last_auth_method=$5,email_verified_at=CASE WHEN lower(director.users.email)=lower($2) THEN COALESCE(director.users.email_verified_at,now()) ELSE director.users.email_verified_at END,
    name=CASE WHEN director.users.name='' THEN $3 ELSE director.users.name END`,
    [id, email, name, classification, method],
  );
  await c.query(
    "INSERT INTO director.verified_addresses(email,owner_id) VALUES($1,$2) ON CONFLICT(email) DO UPDATE SET owner_id=$2",
    [email, id],
  );
  if (principal)
    await c.query(
      "INSERT INTO director.auth_principals(auth_user_id,owner_id) VALUES($1,$2) ON CONFLICT(auth_user_id) DO UPDATE SET last_seen=now()",
      [principal, id],
    );
  await c.query(
    "UPDATE director.users SET canonical_owner_id=$1 WHERE lower(email)=$2 AND email_verified_at IS NOT NULL AND NOT is_anonymous AND retired_at IS NULL",
    [id, email],
  );
  return id;
}

export async function hydrateVerifiedIdentity(
  user: Identity,
): Promise<Identity> {
  if (user.anonymous) return { ...user, founder: false };
  const [state] = await query<{
    canonical_owner_id: string | null;
    retired_at: string | null;
  }>("SELECT canonical_owner_id,retired_at FROM director.users WHERE id=$1", [
    user.id,
  ]);
  if (state?.retired_at)
    throw new AppError(
      401,
      "This old test sign-in has been retired. Continue with your verified account.",
    );
  if (!user.emailVerified) return { ...user, founder: false };
  const owner = await transaction((c) =>
    resolveVerifiedAccount(
      c,
      user.email,
      user.name,
      user.passwordAccount
        ? "legacy password"
        : user.authMethods?.join(", ") || "email",
      undefined,
      state?.canonical_owner_id || user.id,
    ),
  );
  const aliases = await query<{ id: string }>(
    "SELECT id FROM director.users WHERE id=$1 OR canonical_owner_id=$1",
    [owner],
  );
  return {
    ...user,
    id: owner,
    founder: owner === FOUNDER_OWNER,
    accessIds: [
      ...new Set([
        owner,
        ...aliases.map((x) => x.id),
        ...(user.accessIds || []),
      ]),
    ],
  };
}
