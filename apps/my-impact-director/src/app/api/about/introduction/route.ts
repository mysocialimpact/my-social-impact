import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { founder } from "@/lib/auth";
import { privateNetworkKey } from "@/lib/access";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";
import { shed, shedConnected } from "@/lib/shed-service";
import { emailEnabled } from "@/lib/email-save";
const slot = z.iso.datetime();
const secret = z.string().regex(/^[a-f0-9]{64}$/);
const guest = z.object({
  token: secret,
  slot,
  name: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase().max(254),
});
const operations = z.discriminatedUnion("operation", [
  guest.extend({ operation: z.literal("verify") }),
  guest.extend({
    operation: z.literal("create"),
    ticket: z.string().regex(/^\d{13}\.[a-f0-9]{32}$/),
    code: z.string().regex(/^\d{6}$/),
  }),
  z.object({ operation: z.literal("status"), token: secret }),
  z.object({ operation: z.literal("cancel"), token: secret }),
  z.object({ operation: z.literal("move"), token: secret, slot, from: slot }),
]);
function proof(d: z.infer<typeof guest>, ticket: string) {
  const key = process.env.MID_SHED_SERVICE_KEY;
  if (!key) throw new AppError(503, "Booking is temporarily unavailable.");
  const hash = createHmac("sha256", key)
    .update(
      JSON.stringify([
        "about-intro-v1",
        ticket,
        d.token,
        d.slot,
        d.name,
        d.email,
      ]),
    )
    .digest();
  return String(hash.readUInt32BE(0) % 1000000).padStart(6, "0");
}
const json = (data: unknown) =>
  Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
export async function GET() {
  try {
    if (!emailEnabled() || !shedConnected())
      throw new AppError(
        503,
        "Email Marcus while the booking diary is unavailable.",
      );
    return json(await shed("about-intro", { operation: "slots" }));
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const d = operations.parse(await readJson(req, 2500));
    if (
      process.env.MID_ABOUT_INTRO_ENABLED !== "true" &&
      (d.operation === "verify" || d.operation === "create")
    )
      await founder(req);
    const ip = privateNetworkKey(req);
    await rateLimit("about-intro-action:" + ip, 80, 3600);
    if (d.operation === "verify") {
      if (!emailEnabled() || !shedConnected())
        throw new AppError(503, "Booking is temporarily unavailable.");
      await rateLimit("about-intro-mail:" + ip, 12, 3600);
      await rateLimit("about-intro-recipient:" + d.email, 5, 3600);
      const ticket = Date.now() + "." + randomBytes(16).toString("hex");
      const sent = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + process.env.RESEND_API_KEY,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [d.email],
          subject: "Your My Impact Director chat booking code",
          text:
            "Your confirmation code is " +
            proof(d, ticket) +
            ". Enter it on the About page within 15 minutes to book your introductory chat with Marcus. If you did not request this, you can ignore this message.",
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!sent.ok)
        throw new AppError(
          503,
          "We couldn’t send the code. Please try again or email Marcus.",
        );
      return json({ ticket });
    }
    if (d.operation === "create") {
      const age = Date.now() - Number(d.ticket.split(".")[0]);
      if (age < 0 || age > 900000)
        throw new AppError(400, "The code has expired. Request another.");
      await rateLimit("about-intro-attempt:" + d.ticket, 6, 900);
      if (
        !timingSafeEqual(Buffer.from(d.code), Buffer.from(proof(d, d.ticket)))
      )
        throw new AppError(
          400,
          "The code didn’t match. Check the email and try again.",
        );
      return json(
        await shed("about-intro", {
          operation: "create",
          token: d.token,
          slot: d.slot,
          name: d.name,
          email: d.email,
        }),
      );
    }
    return json(await shed("about-intro", d));
  } catch (e) {
    return failure(e);
  }
}
