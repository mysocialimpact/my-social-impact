import Link from "next/link";
import Image from "next/image";
import { query } from "@/lib/db";
import "./founding.css";
import {
  founding50Offer,
  founding50ReviewTitle,
  marcusReviewEmail,
} from "@/lib/founding-50-copy";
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
          <p className="eyebrow">Founding 50 · £150 → £0</p>
          <h1>{founding50ReviewTitle}</h1>
        </header>
        <p>
          <strong>{founding50Offer}</strong>
        </p>
        <p>
          {!launch
            ? "Open your completed review to check eligibility and see available times."
            : launch.available
              ? "One session per organisation. Sign in with a verified account and open your completed Snapshot to claim your place while spaces remain."
              : "New places are currently unavailable. Existing session holders can still book from their completed review."}
        </p>
        <p>
          Discuss your findings with Marcus, co-founder of My Social Impact.
          Bring a draft to plan edits or a finished report to explore how your
          team could collect better evidence. Your feedback helps shape the
          service.
        </p>
        <p>
          Start with a free Social Impact Excellence Snapshot. Open it in My
          Progress to choose a time with Marcus. Once you confirm, the calendar
          invitation includes the meeting details.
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
