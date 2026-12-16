import { SavedReviews } from "@/components/saved-reviews";
import { AssessmentProjectCredits } from "@/components/assessment-project-credits";
import { assessmentStripeConfig } from "@/lib/assessment-stripe";

export const metadata = { title: "My Progress" };

export default function Reviews() {
  return (
    <>
      <SavedReviews />
      {assessmentStripeConfig()?.live === false && <AssessmentProjectCredits />}
    </>
  );
}
