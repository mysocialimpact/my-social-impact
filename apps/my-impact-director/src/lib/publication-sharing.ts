import { assessmentStripeConfig } from "./assessment-stripe";
import { purchasedReports, type PurchasedReport } from "./paid-assessments";
import { accountEvent } from "./account-events";
import { randomUUID } from "node:crypto";
import { recordedAssessmentModels } from "./reviews";
import { tokenHash } from "./access";
import { reportTotal } from "./report-total";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { query } from "./db";
import type { Identity } from "./auth";
import { AppError } from "./security";
import type { ReviewResult } from "./pipeline";

export function publicationSignature(nonce: string) {
  if (!process.env.CRON_SECRET)
    throw new AppError(503, "Sharing is temporarily unavailable.");
  return createHmac("sha256", process.env.CRON_SECRET)
    .update("publication-link-v1:" + nonce)
    .digest("base64url");
}

export async function managePublication(
  user: Identity,
  reviewId: string,
  method: "GET" | "POST" | "DELETE",
  options: { email?: string; ultimate?: boolean } = {},
) {
  if (user.anonymous || !user.emailVerified)
    throw new AppError(403, "Verify your account to manage sharing.");
  z.uuid().parse(reviewId);
  const [owned] = await query(
    `SELECT v.id FROM director.reviews v JOIN director.reports r ON r.id=v.report_id
    WHERE v.id=$1 AND r.expires_at>now() AND v.status='complete' AND v.framework IN ('claims','excellence','report')
    AND jsonb_typeof(v.result->'scores'->v.framework)='object'
    AND (r.owner_id=ANY($2::text[]) OR EXISTS (SELECT 1 FROM director.review_grants g JOIN director.reviews gv ON gv.id=g.review_id WHERE gv.report_id=r.id AND g.owner_id=ANY($2::text[])))`,
    [reviewId, user.accessIds || [user.id]],
  );
  if (!owned) throw new AppError(404, "This report is unavailable.");
  const email = options.email?.trim().toLowerCase();
  const ultimate = options.ultimate === true;
  const publisher = ultimate ? user.id : null;
  if (
    method === "POST" &&
    ultimate &&
    !(await publicUltimate(user, reviewId)).length
  )
    throw new AppError(
      409,
      "The Ultimate AI review is still private or unfinished.",
    );
  if (email) {
    if (method === "POST")
      await query(
        `INSERT INTO director.publication_recipients(review_id,email,ultimate,ultimate_publisher)
      VALUES($1,$2,$3,$4) ON CONFLICT(review_id,email) DO UPDATE SET ultimate=excluded.ultimate,ultimate_publisher=excluded.ultimate_publisher`,
        [reviewId, email, ultimate, publisher],
      );
    if (method === "DELETE")
      await query(
        "DELETE FROM director.publication_recipients WHERE review_id=$1 AND email=$2",
        [reviewId, email],
      );
    return { recipients: await publicationRecipients(reviewId) };
  }
  if (method === "DELETE") {
    await query("DELETE FROM director.publication_links WHERE review_id=$1", [
      reviewId,
    ]);
    await accountEvent(
      user.id,
      "sharing-revoked",
      reviewId,
      `sharing-revoked:${randomUUID()}`,
    );
    return { path: null, recipients: await publicationRecipients(reviewId) };
  }
  const [row] = await query<{ nonce: string; ultimate: boolean }>(
    method === "POST"
      ? "INSERT INTO director.publication_links(review_id,ultimate,ultimate_publisher) VALUES ($1,$2,$3) ON CONFLICT(review_id) DO UPDATE SET ultimate=excluded.ultimate,ultimate_publisher=excluded.ultimate_publisher RETURNING nonce,ultimate"
      : "SELECT nonce,ultimate FROM director.publication_links WHERE review_id=$1",
    method === "POST" ? [reviewId, ultimate, publisher] : [reviewId],
  );
  if (method === "POST" && row)
    await accountEvent(
      user.id,
      "sharing-authorised",
      reviewId,
      `sharing-authorised:${reviewId}:${tokenHash(row.nonce)}`,
    );
  return {
    recipients: await publicationRecipients(reviewId),
    ultimate: !!row?.ultimate,
    path: row
      ? "/shared#" + row.nonce + "." + publicationSignature(row.nonce)
      : null,
  };
}

async function publicationRecipients(reviewId: string) {
  const rows = await query<{ email: string; nonce: string; ultimate: boolean }>(
    "SELECT email,nonce,ultimate FROM director.publication_recipients WHERE review_id=$1 ORDER BY email",
    [reviewId],
  );
  return rows.map(({ email, nonce, ultimate }) => ({
    email,
    ultimate,
    path: "/shared#named." + nonce + "." + publicationSignature(nonce),
  }));
}
export type SharedUltimate = Pick<
  PurchasedReport,
  "framework" | "scores" | "result"
>;
async function publicUltimate(
  user: Identity,
  reviewId: string,
): Promise<SharedUltimate[]> {
  const reports = await purchasedReports(
    user,
    reviewId,
    assessmentStripeConfig(true),
  );
  const latest = reports.find(
    (r) =>
      r.sourceTier === "ultimate" &&
      r.result?.quality?.version === "evidence-v1" &&
      r.status === "ready",
  )?.orderId;
  if (!latest) return [];
  return reports
    .filter((r) => r.orderId === latest && r.status === "ready" && r.result)
    .map(({ framework, result, scores }) => ({ framework, result, scores }));
}
export function publicationNonce(token: string) {
  const unavailable = () =>
    new AppError(
      404,
      "This sharing link is unavailable. Ask the report owner for a current link.",
    );
  const [nonce, mac, ...extra] = token.split(".");
  if (
    extra.length ||
    !z.uuid().safeParse(nonce).success ||
    !/^[\w-]{43}$/.test(mac || "") ||
    !timingSafeEqual(Buffer.from(mac), Buffer.from(publicationSignature(nonce)))
  )
    throw unavailable();
  return nonce;
}
export async function publicationFeedbackContext(token: string) {
  const nonce = publicationNonce(token);
  const [row] = await query<{ framework: string; version: string }>(
    `SELECT v.framework,coalesce(v.result->>'version',v.version) AS version FROM director.publication_links l JOIN director.reviews v ON v.id=l.review_id
    JOIN director.reports r ON r.id=v.report_id WHERE l.nonce=$1 AND r.expires_at>now() AND v.status='complete' AND v.framework IN ('claims','excellence','report')`,
    [nonce],
  );
  return row;
}
export async function readPublication(
  token: string,
  statusOnly: boolean,
  recipient?: Identity | null,
) {
  const named = token.startsWith("named.");
  const nonce = publicationNonce(named ? token.slice(6) : token);
  // No recipient ever receives a grant to the source review or workspace.
  if (
    named &&
    (!recipient?.emailVerified || !recipient.email || recipient.anonymous)
  ) {
    const [valid] = await query(
      `SELECT 1 FROM director.publication_recipients l JOIN director.reviews v ON v.id=l.review_id JOIN director.reports r ON r.id=v.report_id WHERE l.nonce=$1 AND r.expires_at>now() AND v.status='complete'`,
      [nonce],
    );
    if (valid) return { signInRequired: true };
  }

  const unavailable = () =>
    new AppError(
      404,
      "This sharing link is unavailable. Ask the report owner for a current link.",
    );
  const [row] = await query<{
    id: string;
    result: ReviewResult;
    ultimate: boolean;
    ultimate_publisher: string | null;
  }>(
    `SELECT v.id, v.result, l.ultimate,l.ultimate_publisher FROM ${named ? "director.publication_recipients" : "director.publication_links"} l
    JOIN director.reviews v ON v.id=l.review_id JOIN director.reports r ON r.id=v.report_id
    WHERE l.nonce=$1 ${named ? "AND l.email=$2" : ""} AND r.expires_at>now() AND v.status='complete' AND v.framework IN ('claims','excellence','report')`,
    named ? [nonce, recipient?.email?.toLowerCase() ?? ""] : [nonce],
  );
  if (!row) throw unavailable();
  const ultimate =
    row.ultimate && row.ultimate_publisher
      ? await publicUltimate(
          {
            id: row.ultimate_publisher,
            founder: false,
            emailVerified: true,
          } as Identity,
          row.id,
        )
      : [];
  if (row.ultimate && ultimate.length !== 3) throw unavailable();
  if (statusOnly) return { active: true };
  const r = row.result!;
  const f = r.framework;
  if (!f || !r.scores[f]) throw unavailable();
  // The reader receives the published assessment, without workspace identifiers, model traces, or source files.
  const report: ReviewResult = {
    visualFirstImpression:
      r.artDirector?.review.firstImpression ?? r.visualFirstImpression,
    displayOverall: f === "report" ? reportTotal(r) : undefined,
    framework: f,
    version: r.version,
    assessedAt: r.assessedAt,
    context: {
      title: r.context.title,
      organisation: r.context.organisation,
      reportingPeriod: r.context.reportingPeriod,
      activities: [],
      outcomes: [],
      beneficiaries: [],
      limitations: [],
      context: "",
    },
    scores: { [f]: r.scores[f] },
    actions: r.actions,
    editorialIntroduction: r.editorialIntroduction,
    readingNotes: r.readingNotes,
    limitations: r.limitations,
    claims: f === "claims" ? r.claims : [],
    beta: r.beta,
    publicationNotice: r.publicationNotice,
    editorial: r.editorial,
    rating: r.rating,
    pdfChecks: r.pdfChecks,
    creativeDirection: r.creativeDirection,
  };
  return {
    report,
    ultimate,
    assessmentModels: await recordedAssessmentModels(
      row.id,
      r.assessmentProcess?.models,
    ),
  };
}
