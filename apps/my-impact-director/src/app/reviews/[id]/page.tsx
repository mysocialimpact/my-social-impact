import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { publicPricing } from "@/lib/public-pricing";
import { founding50Remaining } from "@/lib/founding-50";
import { ReviewView } from "@/components/review-view";
export default async function Review({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const config = assessmentStripeConfig(true);
  const [pricing, foundingRemaining] = await Promise.all([
    publicPricing(),
    founding50Remaining(),
  ]);
  return (
    <section className="section">
      <ReviewView
        id={id}
        suggested={pricing?.suggested}
        foundingRemaining={foundingRemaining}
        checkout={
          config
            ? { live: config.live, selling: !!assessmentStripeConfig() }
            : undefined
        }
      />
    </section>
  );
}
