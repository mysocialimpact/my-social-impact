import Link from "next/link";
import { Intake } from "@/components/intake";
import { ready } from "@/lib/reviews";
import "./first-review.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Review your impact report for free" };
export default async function Review({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;
  const fromFunders = from === "funders";
  return (
    <section
      id="start-review"
      className="first-review"
      aria-labelledby="first-review-title"
    >
      <header className="first-review-intro">
        <h1 id="first-review-title">
          Review your <span>impact report.</span>
        </h1>
        <p>
          Upload a draft or finished PDF. Your free Social Impact Excellence
          Snapshot starts automatically. See your first findings before signing
          in.
        </p>
        <div className="first-review-file">
          One PDF · Up to 50 MB and 100 pages
        </div>
        <p className="first-review-privacy">
          Your report stays private. Using it for research is optional.{" "}
          <a href="/privacy">Privacy notice</a>
        </p>
        {from !== "sorp2026" && (
          <>
            <p>
              Ultimate AI (£29) reviews your report across all three
              methodologies. Eligible{" "}
              <Link href="/founding-50">Founding 50 organisations</Link> can
              book a free 30-minute human review, normally £150, from the
              completed Snapshot.
            </p>
            <Link href="/impact-report-reviews">How report reviews work →</Link>
          </>
        )}
      </header>
      <div className="first-review-form">
        <Intake
          enabled={ready()}
          hero
          fromFunders={fromFunders}
          sourcePlatform={from === "sorp2026" ? "sorp2026" : "mid"}
        />
      </div>
    </section>
  );
}
