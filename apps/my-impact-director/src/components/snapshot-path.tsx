import Image from "next/image";
import Link from "next/link";
import "./snapshot-path.css";

export function ReportPath() {
  return (
    <Link
      className="snapshot-path"
      href="/social-impact-excellence"
      aria-label="Explore the Social Impact Excellence journey"
    >
      {[
        "Report review",
        "Maturity assessment",
        "Diagnostic",
        "Blueprint",
        "Roadmap",
        "Continuous improvement",
      ].map((stage) => (
        <span key={stage}>{stage}</span>
      ))}
    </Link>
  );
}
export function ScoreContext() {
  return (
    <aside className="score-context">
      <h3>How do you compare?</h3>
      <p>
        <strong>
          A score of 50–60 out of 100 is quite good against our demanding
          standard.
        </strong>{" "}
        Your score reflects what the report demonstrates across five pillars.
        Good practice may go undocumented. A report score alone can’t establish
        organisational maturity or outcomes.
      </p>
      <p>
        We need more reports for reliable benchmarking. Our first milestone is
        50 eligible reports. We’ll publish comparisons only when enough
        organisations have given permission and their data can be grouped
        safely. <Link href="/impact#evidence">Check the evidence →</Link>
      </p>
    </aside>
  );
}
export function SnapshotPath() {
  return (
    <section className="snapshot-pathway" id="scores-to-action">
      <p className="snapshot-label">Human-led. AI-powered.</p>
      <h2>Where next?</h2>
      <div className="snapshot-next">
        <div>
          <h3>Go deeper</h3>
          <p>
            Explore evidence, claims and visual communication in one complete
            review.
          </p>
          <a href="#snapshot-upgrades">Explore Ultimate AI · £29 ↓</a>
        </div>
        <div>
          <h3>Go wider</h3>
          <p>
            Look beyond the PDF. How consistently does your team put the five
            pillars into practice?
          </p>
          <Link href="/social-impact-excellence">
            Explore the Impact Maturity Assessment →
          </Link>
        </div>
        <div>
          <Image
            src="/brand/marcus-warry.jpg"
            width={124}
            height={155}
            alt="Marcus Warry ACA"
          />
          <h3>Add human intelligence</h3>
          <p>
            Founding 50 · The first 50 eligible organisations get a free
            30-minute review with Marcus Warry ACA, co-founder of My Social
            Impact. No paid upgrade needed.
          </p>
          <Link href="/founding-50">Check eligibility and booking →</Link>
        </div>
      </div>
      <ReportPath />
    </section>
  );
}
