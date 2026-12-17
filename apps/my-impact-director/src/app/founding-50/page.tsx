import Link from "next/link";
import { founding50Offer, marcusReviewEmail } from "@/lib/founding-50-copy";
export const metadata = { title: "Founding 50 | My Impact Director" };
export default function Founding50() {
  return (
    <section className="page-wrap">
      <header className="page-title">
        <p className="eyebrow">Ultimate AI · £29 per report</p>
        <h1>
          Founding <em>50.</em>
        </h1>
      </header>
      <p>{founding50Offer}</p>
      <p>
        Each eligible organisation receives one 30-minute report session with
        Marcus Warry ACA. Bring a draft to discuss changes before publication,
        or a finished report to plan what to improve next time.
      </p>
      <p>
        Start with a free snapshot. After buying Ultimate, eligible
        organisations can request their time with Marcus from the completed
        review in My Progress.
      </p>
      <p>
        This offer is separate from the public evidence milestone and the £50
        project kickoff.
      </p>
      <p>
        <Link className="button primary" href="/review?from=founding-50">
          Upload my report →
        </Link>
      </p>
      <p>
        <a href={"mailto:" + marcusReviewEmail}>
          Contact Marcus about a review issue
        </a>
      </p>
    </section>
  );
}
