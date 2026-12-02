import { createHash, createHmac } from "node:crypto";
import { z } from "zod";
import { AppError, secretMatches } from "./security";

export const sorpIntakeOperation = z.enum([
  "begin",
  "part",
  "finish",
  "discard",
  "search",
  "confirm",
  "list",
  "review",
  "start",
  "retry",
]);
export const sorpIntakeProof = z
  .object({
    v: z.literal(1),
    issuer: z.literal("sorp2026"),
    audience: z.literal("mid-charity-review"),
    actor: z
      .object({
        id: z.string().min(1).max(180),
        email: z.email().max(254),
        name: z.string().max(120),
      })
      .strict(),
    action: sorpIntakeOperation,
    bodyDigest: z.string().regex(/^[a-f0-9]{64}$/),
    expires: z.number().int(),
  })
  .strict();

export function assertSorpIntakeProof(
  request: Request,
  bytes: Uint8Array,
  secret: string,
  now = Date.now(),
) {
  if (secret.length < 48)
    throw new AppError(503, "Charity reviews are not configured.");
  const token = request.headers.get("authorization");
  const match = /^SORP-Review ([A-Za-z0-9_-]{16,2400})\.([a-f0-9]{64})$/.exec(
    token || "",
  );
  if (!match)
    throw new AppError(401, "This charity request was not authorised.");
  const [, payload, signature] = match;
  const expected = createHmac("sha256", secret).update(payload).digest("hex");
  if (!secretMatches(signature, expected))
    throw new AppError(401, "This charity request was not authorised.");
  let data: unknown;
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    throw new AppError(401, "This charity request was not authorised.");
  }
  const verified = sorpIntakeProof.safeParse(data);
  const seconds = Math.floor(now / 1000);
  if (
    !verified.success ||
    verified.data.expires <= seconds ||
    verified.data.expires > seconds + 60 ||
    createHash("sha256").update(bytes).digest("hex") !==
      verified.data.bodyDigest
  ) {
    throw new AppError(401, "This charity request was not authorised.");
  }
  return verified.data;
}
