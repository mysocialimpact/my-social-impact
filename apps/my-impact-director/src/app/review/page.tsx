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
  const fromFunders = (await searchParams).from === "funders";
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
          Upload one PDF for three free assessments. See which claims your
          evidence supports and what to improve next.
        </p>
        <div className="first-review-file">
          One PDF · Up to 50 MB and 100 pages
        </div>
        <p className="first-review-privacy">
          Your report stays private. Using it for research is optional.{" "}
          <a href="/privacy">Privacy notice</a>
        </p>
      </header>
      <div className="first-review-form">
        <Intake enabled={ready()} hero fromFunders={fromFunders} />
      </div>
    </section>
  );
}
