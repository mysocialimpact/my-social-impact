import { publicPricing } from "@/lib/public-pricing";
import { publishedOffers } from "@/lib/consultation-promotions";
import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { MeetingCalendar } from "@/components/meeting-calendar";
export const metadata = { title: "Book a Human Intelligence consultation" };
export default async function Book({
  searchParams,
}: {
  searchParams: Promise<{ review?: string; slot?: string; promo?: string }>;
}) {
  const { review, slot = "", promo = "" } = await searchParams;
  const initialSlot =
    /^\d{4}-\d{2}-\d{2}T\d{2}:(00|30):00\.000Z$/.test(slot) &&
    Number.isFinite(Date.parse(slot))
      ? slot
      : "";
  const offers = assessmentStripeConfig()?.bridge
    ? await publishedOffers()
    : null;
  const pricing = await publicPricing();
  return (
    <MeetingCalendar
      publicSuggested={pricing?.suggested.human}
      community={offers?.community}
      founding={offers?.founding}
      initialPromo={
        typeof promo === "string" && /^[a-z0-9_-]{3,32}$/i.test(promo)
          ? promo.toUpperCase()
          : ""
      }
      initialSlot={initialSlot}
      initialReview={review}
    />
  );
}
