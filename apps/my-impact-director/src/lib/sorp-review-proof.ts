import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { AppError } from "./security";

const proof = z.strictObject({
  v: z.literal(2),
  issuer: z.literal("sorp2026"),
  audience: z.literal("mid-charity-review-v2"),
  actor: z.strictObject({
    authority: z.enum(["sorp-platform", "sorp-independent"]),
    id: z.string().min(1).max(256),
    email: z.email().max(254),
    name: z.string().max(120),
    mailboxVerified: z.boolean(),
  }),
  action: z.enum([
    "send-code",
    "confirm-code",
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
    "research",
    "research-consent",
    "quote",
    "checkout",
    "order",
    "slots",
  ]),
  nonce: z.uuid(),
  bodyDigest: z.string().regex(/^[0-9a-f]{64}$/),
  expires: z.number().int(),
});
export function verifySorpRequest(
  header: string | null,
  bytes: Buffer,
  key: string,
  now = Date.now(),
) {
  const denied = () =>
    new AppError(401, "The SORP request could not be verified.");
  if (key.length < 48 || !header || header.length > 4200) throw denied();
  const match = /^SORP-Review ([A-Za-z0-9_-]+)\.([0-9a-f]{64})$/.exec(header);
  if (
    !match ||
    !timingSafeEqual(
      createHmac("sha256", key).update(match[1]).digest(),
      Buffer.from(match[2], "hex"),
    )
  )
    throw denied();
  let value: unknown;
  try {
    value = JSON.parse(Buffer.from(match[1], "base64url").toString("utf8"));
  } catch {
    throw denied();
  }
  const parsed = proof.safeParse(value);
  const sec = Math.floor(now / 1000);
  if (
    !parsed.success ||
    parsed.data.expires <= sec ||
    parsed.data.expires > sec + 45 ||
    parsed.data.bodyDigest !== createHash("sha256").update(bytes).digest("hex")
  )
    throw denied();
  return parsed.data;
}
