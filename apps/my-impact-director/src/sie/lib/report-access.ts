import { createHmac, timingSafeEqual } from "node:crypto";

function signingSecret() {
  const secret = process.env.REPORT_LINK_SECRET || process.env.MSI_BETA_SECRET;
  if (!secret) throw new Error("REPORT_LINK_SECRET is not configured.");
  return secret;
}

function signature(reportId: string, shareVersion: number) {
  return createHmac("sha256", signingSecret()).update(`${reportId}:${shareVersion}`).digest("base64url");
}

export function createReportAccessToken(reportId: string, shareVersion: number) {
  return `${reportId}.${signature(reportId, shareVersion)}`;
}

export function readReportAccessToken(token: string) {
  const separator = token.lastIndexOf(".");
  if (separator < 1 || token.length > 180) return null;
  const reportId = token.slice(0, separator);
  const supplied = token.slice(separator + 1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(supplied)) return null;
  return { reportId, supplied };
}

export function reportAccessTokenMatches(token: string, shareVersion: number) {
  const parsed = readReportAccessToken(token);
  if (!parsed) return null;
  const expected = signature(parsed.reportId, shareVersion);
  const left = Buffer.from(parsed.supplied);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right) ? parsed.reportId : null;
}
