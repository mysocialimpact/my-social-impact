import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { publicPricing } from "@/lib/public-pricing";
import { ReviewView } from "@/components/review-view";
export default async function Review({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const config = assessmentStripeConfig(true);
  return (
    <section className="section">
      <ReviewView
        id={id}
        suggested={(await publicPricing())?.suggested}
        checkout={
          config
            ? { live: config.live, selling: !!assessmentStripeConfig() }
            : undefined
        }
      />
    </section>
  );
}
