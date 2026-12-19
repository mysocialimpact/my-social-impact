import Link from "next/link";
import { REPORT_VERSION, isVisualFirstReport } from "@/lib/report-methodology";
export function CreativeCaveat({
  version,
  booking,
}: {
  version?: string;
  booking?: boolean;
}) {
  return (
    <div
      role="note"
      className="creative-caveat"
      aria-label="Creative assessment limitations"
    >
      <p className="eyebrow">Impact Design Review</p>
      <h3>Where human judgement matters most</h3>
      <p>
        Great design involves creativity, interpretation, emotional engagement
        and understanding your audience. Of our three assessment methodologies,
        this is the one where human creative judgement plays the greatest role.
      </p>
      <p>
        {isVisualFirstReport(version ?? REPORT_VERSION)
          ? "Visual AI examines the actual pages throughout your report to understand typography, composition, readability, storytelling and data presentation. A separate scoring pass applies the criteria, then a final visual check revisits key pages and tests whether the scores reflect the reading experience."
          : "This review draws on the source document and the page images recorded in the assessment. Its findings reflect the available visual evidence and the methodology used at the time."}
      </p>
      <p>
        Use the results as an informed, independent perspective and a starting
        point for discussion. A human reviewer can bring fresh creative
        judgement and help you decide what to improve for your audience.
      </p>
      {booking ? (
        <p>
          <a href="#founding-session">
            Discuss the design of your report with Marcus →
          </a>
        </p>
      ) : (
        <>
          {" "}
          <p>
            <Link href="/services/expert-review">
              Explore a professional human creative review →
            </Link>
          </p>
          <p>
            <Link href="/founding-50">See the Founding 50 offer →</Link> The
            first 50 eligible organisations that purchase Ultimate AI for £29
            qualify for a complimentary 30-minute human review.
          </p>
        </>
      )}
    </div>
  );
}
