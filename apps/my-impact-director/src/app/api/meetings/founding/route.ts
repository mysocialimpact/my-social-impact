import { z } from "zod";
import { identity } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  reserveSnapshotSession,
  founding50Entitlement,
} from "@/lib/founding-50";
import { getReview, reviewAccess } from "@/lib/reviews";
import {
  AppError,
  failure,
  rateLimit,
  readJson,
  sameOrigin,
} from "@/lib/security";
import { shed } from "@/lib/shed-service";

export const maxDuration = 60;

const request = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open"), review: z.uuid() }).strict(),
  z
    .object({
      action: z.literal("book"),
      review: z.uuid(),
      slot: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:(00|30):00\.000Z$/),
      name: z.string().trim().min(2).max(100),
      contactConsent: z.literal(true),
      shareReview: z.boolean(),
    })
    .strict(),
]);

type Appointment =
  | { state: "unbooked"; slots: string[] }
  | { state: "cancelled" }
  | {
      state: "confirmed";
      slot: string;
      meet: string | null;
      shareReview: boolean;
    };

function reply(data: object) {
  return Response.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await identity(req);
    if (
      !user.emailVerified ||
      user.anonymous ||
      user.founder ||
      user.founderInUserMode
    ) {
      throw new AppError(
        403,
        "Use a verified customer account to book your Founding 50 review.",
      );
    }
    const input = request.parse(await readJson(req));
    await rateLimit("founding-calendar:" + user.id, 24, 3600);
    const review = await getReview(user, input.review);
    if (!(await reviewAccess(user, review))) {
      throw new AppError(
        403,
        "Save this Snapshot to your verified account to book.",
      );
    }
    const [legacy] = await query(
      `SELECT 1 FROM director.enquiries e JOIN director.reviews v ON v.id=e.review_id
       WHERE e.owner_id=$1 AND v.report_id=$2 AND e.service='discussion'
       AND e.message LIKE 'Founding 50 · 30-minute session request. %'`,
      [user.id, review.report_id],
    );
    if (legacy) return reply({ state: "requested" });

    const place =
      (await founding50Entitlement(user.id, input.review)) ??
      (await reserveSnapshotSession(user.id, input.review));
    if (!place) {
      throw new AppError(
        409,
        "A Founding 50 place is currently unavailable for this organisation.",
      );
    }
    if (!place.ready) {
      throw new AppError(
        409,
        "Booking opens when your eligible assessment is ready.",
      );
    }
    const appointment = await shed<Appointment>("founding-review", {
      operation: input.action,
      place: String(place.place),
      ...(input.action === "book"
        ? {
            slot: input.slot,
            name: input.name,
            email: user.email,
            review: input.shareReview ? place.review : "",
          }
        : {}),
    });

    if (appointment.state === "confirmed") {
      // The calendar is authoritative. A retry after a dropped response records
      // the same confirmed appointment and the consent saved with that event.
      await query(
        `INSERT INTO director.enquiries
          (owner_id,review_id,service,message,share_review,contact_name,contact_email,calendar_founding_place)
         VALUES($1,$2,'discussion',$3,$4,$5,$6,$7)
         ON CONFLICT(calendar_founding_place) DO NOTHING`,
        [
          user.id,
          place.review,
          "Founding 50 · Calendar booking confirmed for " +
            appointment.slot.replace("T", " ").replace(".000Z", " UTC") +
            ".",
          appointment.shareReview,
          input.action === "book" ? input.name : user.name,
          user.email,
          place.place,
        ],
      );
      return reply({
        state: appointment.state,
        slot: appointment.slot,
        meet: appointment.meet,
      });
    }
    return reply(appointment);
  } catch (error) {
    return failure(error);
  }
}
