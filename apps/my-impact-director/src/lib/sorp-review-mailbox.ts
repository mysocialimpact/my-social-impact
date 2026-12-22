import { createHash, randomBytes } from "node:crypto";
import { query, transaction } from "./db";
import { emailEnabled } from "./email-save";
import { AppError, rateLimit } from "./security";

const purpose = "/charity-impact-reports/mailbox/";
const normal = (email: string) => email.trim().toLowerCase();
const digest = (code: string) =>
  createHash("sha256")
    .update(purpose + code)
    .digest("hex");

export async function sendReportCode(owner: string, email: string) {
  if (!emailEnabled())
    throw new AppError(503, "Email verification is temporarily unavailable.");
  const recipient = normal(email);
  await rateLimit("sorp-mail:" + owner, 4, 3600);
  await rateLimit("sorp-mail-recipient:" + recipient, 6, 3600);
  const code = randomBytes(12).toString("hex");
  const hash = digest(code);
  await query(
    "INSERT INTO director.email_links(token_hash,owner_id,email,expires_at,return_path) VALUES($1,$2,$3,now()+interval '15 minutes',$4)",
    [hash, owner, recipient, purpose],
  );
  try {
    const delivered = await fetch("https://api.resend.com/emails", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: {
        "content-type": "application/json",
        authorization: "Bearer " + process.env.RESEND_API_KEY,
        "idempotency-key": "sorp-report-" + hash,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [recipient],
        subject: "Your SORP 2026 charity report verification code",
        text:
          "Enter this code in your open Charity Impact Reports page on sorp2026.org to confirm your email address. It expires in 15 minutes.\n\n" +
          code,
      }),
    });
    if (!delivered.ok) throw Error();
  } catch {
    await query("DELETE FROM director.email_links WHERE token_hash=$1", [hash]);
    throw new AppError(
      503,
      "Your verification email could not be delivered. Please try again.",
    );
  }
}
export async function confirmReportCode(
  owner: string,
  email: string,
  code: string,
) {
  await rateLimit("sorp-mail-check:" + owner, 12, 900);
  await transaction(async (client) => {
    const consumed = await client.query(
      "UPDATE director.email_links SET used_at=now() WHERE token_hash=$1 AND owner_id=$2 AND email=$3 AND return_path=$4 AND expires_at>now() AND used_at IS NULL RETURNING owner_id",
      [digest(code), owner, normal(email), purpose],
    );
    if (!consumed.rowCount)
      throw new AppError(
        400,
        "Check the code from your most recent email or request another.",
      );
    const updated = await client.query(
      "UPDATE director.users SET email_verified_at=now() WHERE id=$1 AND lower(email)=$2 AND retired_at IS NULL RETURNING id",
      [owner, normal(email)],
    );
    if (!updated.rowCount)
      throw new AppError(409, "Sign in to your SORP account again.");
    await client.query(
      "UPDATE director.email_links SET used_at=now() WHERE owner_id=$1 AND return_path=$2 AND used_at IS NULL",
      [owner, purpose],
    );
  });
}
