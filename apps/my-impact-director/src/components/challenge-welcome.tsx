"use client";
import { resultAction, useChallengeResults } from "./challenge-activity";
import {
  challengePath,
  groups,
  percentages,
  pillars,
  type Membership,
} from "@/lib/challenge";
import { PassItOn } from "./challenge-journey";
import s from "./challenge-journey.module.css";
import { founding50Path } from "@/lib/founding-50-copy";
import type { ReviewPreviewData } from "@/lib/review-editorial";
export function ChallengeWelcome({
  membership: { group, festive, place, duplicate, benchmark: b },
  reviewId,
  preview,
  score,
}: {
  membership: Membership;
  reviewId: string;
  preview?: ReviewPreviewData | null;
  score?: Parameters<typeof percentages>[0];
}) {
  useChallengeResults(reviewId);
  const own = preview
    ? [
        preview.rating?.percent,
        ...pillars.map((n) => preview.areas.find((a) => a.name === n)?.percent),
      ]
    : percentages(score)?.map(Math.round);
  return (
    <>
      <section className={s.details}>
        <h2>Welcome to The Great British Impact Challenge.</h2>
        <p>
          {groups[group]} benchmark ·{" "}
          {place
            ? "Your organisation is counted."
            : duplicate
              ? "Your organisation is already counted."
              : "We’ll check your details before counting your review."}{" "}
          Your scores stay private.
        </p>
        {b.remaining !== 0 && (
          <p>
            <a
              onClick={() => resultAction(reviewId, "offer")}
              href={founding50Path}
            >
              Founding 50
            </a>{" "}
            · The first 50 eligible organisations to upgrade to Ultimate AI for
            £29 get a free 30-minute meeting with Marcus Warry ACA.
          </p>
        )}
        {b.averages && own?.[0] != null ? (
          <details open>
            <summary>Compare with {b.sample} participant reports</summary>
            <table
              id="challenge-comparison"
              style={{
                width: "100%",
                maxWidth: 540,
                textAlign: "left",
                fontSize: "clamp(12px,3vw,16px)",
              }}
            >
              <thead>
                <tr>
                  <th>Excellence</th>
                  <th>You</th>
                  <th>Average</th>
                </tr>
              </thead>
              <tbody>
                {["Overall", ...pillars].map((p, i) => (
                  <tr key={p}>
                    <th>{p}</th>
                    <td>{own[i]}%</td>
                    <td>{b.averages![i]}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ) : (
          <p>
            {b.averages
              ? "Provisional scores aren’t compared."
              : "Comparisons start at five eligible scores."}
          </p>
        )}
        <p>
          We update each group every five eligible scores. The sample represents
          participants only.{" "}
          <a
            onClick={() => resultAction(reviewId, "benchmark")}
            href={challengePath + "?group=" + group + "#benchmark"}
          >
            See live progress →
          </a>
        </p>
      </section>
      <PassItOn festive={festive} reviewId={reviewId} />
    </>
  );
}
