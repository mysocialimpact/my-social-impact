import { createHmac, timingSafeEqual } from "node:crypto";

const linkLifetime = 7 * 24 * 3600;

function sign(payload: string) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error("Report link signing is unavailable.");
  return createHmac("sha256", secret)
    .update("mid-excellence-report-share:" + payload)
    .digest("base64url");
}

export function createReportAccessToken(reportId: string, version: number) {
  const expires = Math.floor(Date.now() / 1000) + linkLifetime;
  const payload = `${reportId}.${version}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function readReportAccessToken(token: string) {
  const values = /^([0-9a-f-]{36})\.(\d{1,10})\.(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!values) return null;
  const [, reportId, version, expires, signature] = values;
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return null;
  const expected = sign(`${reportId}.${version}.${expires}`);
  return timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
    ? { reportId, version: Number(version) }
    : null;
}
