import { assessmentStripeConfig } from "@/lib/assessment-stripe";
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
        checkout={
          config
            ? { live: config.live, selling: !!assessmentStripeConfig() }
            : undefined
        }
      />
    </section>
  );
}
