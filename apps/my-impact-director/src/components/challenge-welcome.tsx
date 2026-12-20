"use client";
import { regions } from "@/lib/challenge-regions";
import { resultAction, useChallengeResults } from "./challenge-activity";
import { percentages, pillars, type Membership } from "@/lib/challenge";
import { PassItOn } from "./challenge-journey";
import s from "./challenge-journey.module.css";
import { founding50Path } from "@/lib/founding-50-copy";
import type { ReviewPreviewData } from "@/lib/review-editorial";
export function ChallengeWelcome({
  membership: {
    region,
    country,
    comparisons,
    contribute,
    festive,
    place,
    duplicate,
    benchmark: b,
  },
  reviewId,
  preview,
  score,
}: {
  membership: Exclude<Membership, { pending: true }>;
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
        <h2>Welcome to {regions[region].name}.</h2>
        <p>
          {country} ·{" "}
          {duplicate
            ? "Your organisation is already counted."
            : "Thank you for joining."}{" "}
          {!contribute
            ? "Your scores are excluded from benchmarking."
            : place
              ? "Your entry is verified."
              : "We’ll check your details before including eligible scores."}{" "}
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
        <div
          id={
            comparisons.some((x) => x.averages) && own?.[0] != null
              ? "challenge-comparison"
              : undefined
          }
        >
          {comparisons.map(({ averages, sample, date, label }) =>
            averages && own?.[0] != null ? (
              <details key={label} open>
                <summary>
                  {label} · {sample} reports · {date}
                </summary>
                <table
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
                        <td>{averages[i]}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            ) : (
              <p key={label}>
                {label} ·{" "}
                {averages
                  ? "Provisional scores aren’t compared."
                  : "Awaiting a comparable sample."}
              </p>
            ),
          )}
        </div>
        <p>
          We update each group every five verified scores using the same
          methodology. International comparisons need two or more countries. The
          sample represents participants only.{" "}
          <a
            onClick={() => resultAction(reviewId, "benchmark")}
            href={regions[region].path + "#benchmark"}
          >
            See live progress →
          </a>
        </p>
        <p>
          Your digital review opens here. Once saved, return to{" "}
          <a href="/reviews">My Progress</a> to revisit your findings and see
          how the benchmark changes.
        </p>
      </section>
      <PassItOn festive={festive} region={region} reviewId={reviewId} />
    </>
  );
}
