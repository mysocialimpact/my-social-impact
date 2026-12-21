import { festiveChallenge } from "@/lib/challenge-season";
import { offer, challengePath } from "@/lib/challenge";
import Link from "next/link";
import { Intake } from "@/components/intake";
import { ready } from "@/lib/reviews";
import { MAX_FILE_LABEL, MAX_PAGES } from "@/lib/file-limits";
import "./first-review.css";
export const dynamic = "force-dynamic";
export const metadata = { title: "Review your impact report for free" };
export default async function Review({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[] }>;
}) {
  const { from } = await searchParams;
  const challenge = from === "gbic";
  const fromFunders = from === "funders";
  return (
    <section
      id="start-review"
      className="first-review"
      aria-labelledby="first-review-title"
    >
      <header className="first-review-intro">
        {challenge && (
          <a href={challengePath}>The Great British Impact Challenge</a>
        )}
        <h1 id="first-review-title">
          Review your <span>impact report.</span>
        </h1>
        <p>
          Upload your report or paste a public report link. Your free Social
          Impact Excellence Snapshot starts automatically. See your score and
          first findings straight away. Sign in afterwards to save your review
          and open the full digital report.
        </p>
        <div className="first-review-file">
          One report · Up to {MAX_FILE_LABEL} and {MAX_PAGES} pages
        </div>
        <p className="first-review-privacy">
          Your report stays private. Using it for research is optional.{" "}
          <a href="/privacy">Privacy notice</a>
        </p>
        {challenge && (
          <p>
            {offer} <Link href="/founding-50">Founding 50 terms</Link>
          </p>
        )}
        {!challenge && from !== "sorp2026" && (
          <>
            <p>
              Ultimate AI (£29) reviews your report across all three
              methodologies. Eligible{" "}
              <Link href="/founding-50">Founding 50</Link> customers who buy
              Ultimate AI for £29 also receive a 30-minute review, normally
              £150.
            </p>
            <Link href="/impact-report-reviews">How report reviews work →</Link>
          </>
        )}
      </header>
      <div className="first-review-form">
        <Intake
          challenge={challenge}
          festive={festiveChallenge() && from !== "sorp2026" && !fromFunders}
          enabled={ready()}
          hero
          fromFunders={fromFunders}
          sourcePlatform={from === "sorp2026" ? "sorp2026" : "mid"}
        />
      </div>
    </section>
  );
}
