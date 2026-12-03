import Link from "next/link";
import { ReviewUpgradeExample } from "./review-upgrade-example";
import { freeProposition } from "@/lib/review-proposition";
import type { Framework } from "@/lib/rubric";

export function IntelligenceOffers({ framework }: { framework: Framework }) {
  return (
    <section
      className="report-pricing-note"
      aria-labelledby="intelligence-title"
    >
      <h2 id="intelligence-title">Explore your own report</h2>
      <p>
        {freeProposition} A complete review examines the claims, reporting
        practice and design of your PDF.
      </p>
      <Link className="button primary" href="/review">
        Start a free snapshot →
      </Link>
      <p>
        <Link href="/pricing">Compare the complete reviews →</Link>
      </p>
      <ReviewUpgradeExample framework={framework} />
    </section>
  );
}
