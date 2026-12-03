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
          Upload one PDF and choose your free snapshot. Explore the evidence
          behind your claims or the quality of your impact reporting. A paid
          review adds all three perspectives, including design.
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
