import { VERSION } from "./rubric";
import { z } from "zod";
import { query, transaction } from "./db";
import { publicationNonce, publicationSignature } from "./publication-sharing";
import { reviewPreview } from "./review-editorial";
import type { ReviewResult } from "./pipeline";
import type { Identity } from "./auth";
import type { FreePerspective } from "./snapshot-choice";
import { AppError } from "./security";

const eligible = `v.status='complete' AND v.framework IN ('claims','excellence')
 AND v.version LIKE '%-snapshot-v1-%' AND r.commercial_model='snapshot_v1'
 AND (r.report_context->>'stage' IS NULL OR r.report_context->>'stage'='published') AND v.result->'scores'->v.framework IS NOT NULL AND r.expires_at>now()`;
const source = "director.reviews v JOIN director.reports r ON r.id=v.report_id";
const unavailable = () =>
  new AppError(
    404,
    "This invitation is unavailable. Ask the sender for a current link.",
  );

export async function manageInvitations(
  user: Identity,
  review: string,
  email?: string,
  revoke?: string,
) {
  if (!user.founder || !user.emailVerified)
    throw new AppError(403, "Founder access required.");
  z.uuid().parse(review);
  const [owned] = await query(
    `SELECT 1 FROM ${source} JOIN director.users u ON u.id=r.owner_id WHERE v.id=$1 AND coalesce(u.canonical_owner_id,u.id)=$2 AND ${eligible}`,
    [review, user.id],
  );
  if (!owned) throw unavailable();
  if (revoke)
    await query(
      "DELETE FROM director.review_invitations WHERE nonce=$1 AND review_id=$2 AND issuer_id=$3",
      [z.uuid().parse(revoke), review, user.id],
    );
  if (email)
    await query(
      `INSERT INTO director.review_invitations(review_id,issuer_id,recipient) VALUES($1,$2,$3) ON CONFLICT(review_id,recipient) DO NOTHING`,
      [review, user.id, z.email().max(254).parse(email.trim().toLowerCase())],
    );
  const rows = await query<{
    nonce: string;
    recipient: string;
    claimed: boolean;
  }>(
    "SELECT nonce,recipient,claimed_by IS NOT NULL AS claimed FROM director.review_invitations WHERE review_id=$1 AND issuer_id=$2 ORDER BY created_at DESC",
    [review, user.id],
  );
  return rows.map((i) => ({
    ...i,
    path: "/shared#invite." + i.nonce + "." + publicationSignature(i.nonce),
  }));
}

export async function readInvitation(token: string, statusOnly: boolean) {
  const nonce = publicationNonce(token);
  const [row] = await query<{
    framework: FreePerspective;
    result: ReviewResult;
  }>(
    `SELECT ${statusOnly ? "1" : "v.framework,v.result"} FROM director.review_invitations i JOIN director.reviews v ON v.id=i.review_id JOIN director.reports r ON r.id=v.report_id WHERE i.nonce=$1 AND ${eligible}`,
    [nonce],
  );
  if (!row) throw unavailable();
  return statusOnly
    ? { active: true }
    : {
        invitation: {
          id: nonce,
          framework: row.framework,
          preview: reviewPreview(row.result, row.framework),
        },
      };
}

export async function claimInvitation(user: Identity, nonce: string) {
  if (user.anonymous || !user.emailVerified || !user.email || user.founder)
    throw new AppError(
      403,
      "Sign in with the verified email address the founder invited.",
    );
  z.uuid().parse(nonce);
  return transaction(async (client) => {
    const {
      rows: [i],
    } = await client.query(
      `SELECT i.*,v.report_id,v.framework,v.version FROM director.review_invitations i JOIN director.reviews v ON v.id=i.review_id JOIN director.reports r ON r.id=v.report_id WHERE i.nonce=$1 AND i.recipient=$2 AND ${eligible} FOR UPDATE OF i`,
      [nonce, user.email.toLowerCase().trim()],
    );
    if (!i)
      throw new AppError(
        403,
        "Check the link and sign in with the email address the founder invited.",
      );
    if (i.claimed_by) {
      if (i.claimed_by !== user.id || !i.copy_id) throw unavailable();
      return { id: i.copy_id };
    }
    async function copyReport(owner: string) {
      const {
        rows: [report],
      } = await client.query(
        `INSERT INTO director.reports(owner_id,initiated_by,title,organisation,reporting_period,sha256,file_bytes,pages,understanding_ready,consent_version,commercial_model,free_perspective,origin,report_context)
        SELECT $1,$2,title,organisation,reporting_period,sha256,file_bytes,pages,true,'founder-invitation-v1','snapshot_v1',$3,'customer','{"stage":"published","priorities":""}' FROM director.reports WHERE id=$4
        ON CONFLICT(owner_id,sha256) DO NOTHING RETURNING id`,
        [owner, user.id, i.framework, i.report_id],
      );
      return report;
    }
    let r = await copyReport(user.id);
    if (!r) {
      // Preserve an existing upload of the same PDF, including its private notes and purchases.
      // A separately owned workspace linked only to this recipient keeps the two editions independent.
      const owner = "outreach_" + nonce;
      await client.query(
        "INSERT INTO director.users(id,email,name,is_anonymous,canonical_owner_id) VALUES($1,'','',true,$2)",
        [owner, user.id],
      );
      r = await copyReport(owner);
    }
    await client.query(
      `INSERT INTO director.reviews(report_id,initiated_by,version,framework,status,stage,origin) VALUES($1,$2,$3,'document','complete',4,'customer')`,
      [r.id, user.id, VERSION + "-document"],
    );
    const {
      rows: [copy],
    } = await client.query(
      `INSERT INTO director.reviews(report_id,initiated_by,version,framework,status,stage,origin,result)
      SELECT $1,$2,version,framework,'complete',stage,'customer',result FROM director.reviews WHERE id=$3 RETURNING id`,
      [r.id, user.id, i.review_id],
    );
    await client.query(
      "INSERT INTO director.review_grants(review_id,owner_id) VALUES($1,$2)",
      [copy.id, user.id],
    );
    await client.query(
      "UPDATE director.review_invitations SET claimed_by=$2,copy_id=$3 WHERE nonce=$1",
      [nonce, user.id, copy.id],
    );
    return { id: copy.id };
  });
}
