import Image from "next/image";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import { perspectives } from "@/lib/review-proposition";

export function ReportPerspectives() {
  return (
    <div className="studio-perspectives">
      {perspectives.map((f) => (
        <article className="studio-framework" key={f.id}>
          <Image
            src={`/brand/${f.logo}`}
            alt={f.name}
            width={104}
            height={104}
          />
          <div>
            <p className="perspective-access">
              {f.id === "report"
                ? "Included in paid reviews"
                : "Available as your free snapshot"}
            </p>
            <h3>{f.name}</h3>
            {f.id !== "report" && (
              <a href={f.id === "claims" ? claimsCode.path : excellence.path}>
                Explore {f.id === "claims" ? claimsCode.name : excellence.name}{" "}
                →
              </a>
            )}
            <p className="framework-question">{f.question}</p>
            <p className="framework-pillars">{f.pillars}</p>
            <details className="assessment-method">
              <summary>How this assessment works</summary>
              <div>
                <p>{f.explanation}</p>
                <p>
                  Indicative scores, source references and practical
                  improvements. These reviews do not independently verify your
                  organisation’s impact.
                </p>
                <a href={f.href}>{f.link} →</a>
              </div>
            </details>
          </div>
        </article>
      ))}
    </div>
  );
}
