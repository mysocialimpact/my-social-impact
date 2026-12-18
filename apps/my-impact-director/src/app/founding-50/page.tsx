import Link from "next/link";
import Image from "next/image";
import { query } from "@/lib/db";
import "./founding.css";
import { founding50Offer, marcusReviewEmail } from "@/lib/founding-50-copy";
export const metadata = { title: "Founding 50 | My Impact Director" };
export const dynamic = "force-dynamic";
export default async function Founding50() {
  const [launch] = await query<{ available: boolean }>(
    `SELECT starts_at<=now() AND (SELECT coalesce(max(place),0)<50 FROM director.founding_50_places) AS available FROM director.founding_50_launch WHERE singleton`,
  ).catch(() => []);

  return (
    <section className="page-wrap founding-spread">
      <Image
        src="/brand/marcus-warry.jpg"
        width={460}
        height={575}
        alt="Marcus Warry ACA"
        priority
      />
      <div>
        <header className="page-title">
          <p className="eyebrow">Ultimate AI · £29 per report</p>
          <h1>
            Founding <em>50.</em>
          </h1>
        </header>
        <p>
          <strong>{founding50Offer}</strong>
        </p>
        <p>
          {!launch
            ? "We can’t confirm current availability. Please check with Marcus before purchasing."
            : launch.available
              ? "Places are allocated when payment is confirmed, one per organisation. A free upload does not reserve a place."
              : "New places are currently unavailable. Existing session holders can still request a time."}
        </p>
        <p>
          Discuss your findings with Marcus, co-founder of My Social Impact.
          Bring a draft to plan edits or a finished report to explore how your
          team could collect better evidence. Your feedback helps shape the
          service.
        </p>
        <p>
          Start with a free Social Impact Excellence Snapshot. The session
          requires a qualifying Ultimate purchase. Once all three assessments
          are ready, eligible organisations can request their time with Marcus
          from the completed review in My Progress. Marcus confirms the
          appointment separately.
        </p>
        <p>
          This offer is separate from the public evidence milestone and the £50
          project kickoff.
        </p>
        <p>
          <Link className="button secondary" href="/reviews#saved-reports">
            Check my completed review →
          </Link>{" "}
          <Link className="button primary" href="/review?from=founding-50">
            Upload my report →
          </Link>
        </p>
        <p>
          <a href={"mailto:" + marcusReviewEmail}>
            Contact Marcus about a review issue
          </a>
        </p>
      </div>
    </section>
  );
}
