import { z } from "zod";
import { privateNetworkKey } from "@/lib/access";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";
import { shed, shedConnected } from "@/lib/shed-service";
const slot = z.iso.datetime();
const secret = z.string().regex(/^[a-f0-9]{64}$/);
const guest = z.object({
  token: secret,
  slot,
  name: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase().max(254),
});
const operations = z.discriminatedUnion("operation", [
  guest.extend({ operation: z.literal("create") }),
  z.object({ operation: z.literal("status"), token: secret }),
  z.object({ operation: z.literal("cancel"), token: secret }),
  z.object({ operation: z.literal("move"), token: secret, slot, from: slot }),
]);
const json = (data: unknown) =>
  Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
export async function GET() {
  try {
    if (!shedConnected())
      throw new AppError(
        503,
        "The booking diary is temporarily unavailable. Please try again shortly.",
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
    const ip = privateNetworkKey(req);
    await rateLimit("about-intro-action:" + ip, 80, 3600);
    if (d.operation === "create") {
      await rateLimit("about-intro-book:" + ip, 8, 3600);
      await rateLimit("about-intro-recipient:" + d.email, 3, 3600);
    }
    return json(await shed("about-intro", d));
  } catch (e) {
    return failure(e);
  }
}
