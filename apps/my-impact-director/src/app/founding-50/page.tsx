import Link from "next/link";
import Image from "next/image";
import { founding50Remaining } from "@/lib/founding-50";
import "./founding.css";
import {
  founding50Offer,
  founding50ReviewTitle,
  marcusReviewEmail,
} from "@/lib/founding-50-copy";
export const metadata = { title: "Founding 50 | My Impact Director" };
export const dynamic = "force-dynamic";
export default async function Founding50() {
  const remaining = await founding50Remaining();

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
          <p className="eyebrow">Founding 50 · £150 professional review</p>
          <h1>{founding50ReviewTitle}</h1>
        </header>
        <p>
          <strong>{founding50Offer}</strong>
        </p>
        <p>
          {remaining === 0
            ? "All places have been allocated. Eligible customers can book from their completed Ultimate AI review."
            : remaining != null
              ? `${remaining} of 50 places remaining. One review per organisation.`
              : "Check your completed Ultimate AI review for booking eligibility."}
        </p>
        <p>
          Discuss your findings with Marcus, co-founder of My Social Impact.
          Bring a draft to plan edits or a finished report to explore how your
          team could collect better evidence. Your feedback helps shape the
          service.
        </p>
        <p>
          Start with a free Social Impact Excellence Snapshot, then upgrade to
          Ultimate AI. If you qualify, choose a time with Marcus directly from
          your completed Ultimate AI review in My Progress.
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
