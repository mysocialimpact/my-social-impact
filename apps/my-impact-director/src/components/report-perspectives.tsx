import Image from "next/image";
import { designReviewPath } from "@/lib/service-journeys";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import { perspectives } from "@/lib/review-proposition";

const frameworkLinks = {
  claims: claimsCode.path,
  excellence: excellence.path,
  report: designReviewPath,
};

export function ReportPerspectives() {
  return (
    <div className="studio-perspectives assessment-spread">
      {perspectives.map((f) => (
        <article className="assessment-panel" key={f.id}>
          <div className="assessment-mark">
            <Image
              src={`/brand/${f.logo}`}
              alt=""
              width={104}
              height={104}
            />
          </div>
          <p className="assessment-access">
            {f.id === "report" ? "Paid reviews" : "Free choice · Paid reviews"}
          </p>
          <h3>{f.name}</h3>
          <p className="assessment-question">{f.question}</p>
          <p className="assessment-pillars">{f.pillars}</p>
          <details className="assessment-method">
            <summary>How this assessment works</summary>
            <div>
              <p>{f.explanation}</p>
              <a href={frameworkLinks[f.id]}>Explore the framework →</a>
            </div>
          </details>
        </article>
      ))}
    </div>
  );
}
