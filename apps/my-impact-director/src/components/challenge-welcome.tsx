import {
  challengePath,
  challengeUrl,
  consultationLimit,
  percentages,
  pillars,
  type Membership,
} from "@/lib/challenge";
import { marcusReviewEmail } from "@/lib/founding-50-copy";
import type { ReviewPreviewData } from "@/lib/review-editorial";
export function ChallengeWelcome({
  membership: { place, duplicate, benchmark: b },
  reviewId,
  preview,
  score,
}: {
  membership: Membership;
  reviewId: string;
  preview?: ReviewPreviewData | null;
  score?: Parameters<typeof percentages>[0];
}) {
  const own = preview
    ? [
        preview.rating?.percent,
        ...pillars.map((n) => preview.areas.find((a) => a.name === n)?.percent),
      ]
    : percentages(score)?.map(Math.round);
  const text =
    "We’ve joined The Great British Impact Challenge. Get your free impact report review and help build a UK B Corp benchmark. " +
    challengeUrl;
  return (
    <section
      style={{
        background: "var(--soft)",
        padding: "clamp(18px,3vw,40px)",
        marginBottom: 24,
        color: "var(--ink)",
      }}
    >
      <h2>Welcome to The Great British Impact Challenge.</h2>
      <p>
        {place
          ? "Your organisation is counted."
          : duplicate
            ? "Your organisation is already counted."
            : "Your results are ready. We’ll check your UK B Corp details before counting your review."}{" "}
        Your scores stay private. The paid Founding 50 promotion below is
        separate.
      </p>
      {place && place <= consultationLimit && (
        <p>
          You’re one of the first 50.{" "}
          <a
            href={
              "mailto:" +
              marcusReviewEmail +
              "?subject=Challenge%20consultation&body=" +
              encodeURIComponent(
                "Please arrange our free 30-minute consultation. Challenge place " +
                  place +
                  ", reference " +
                  reviewId,
              )
            }
          >
            Arrange your free 30 minutes with Marcus Warry ACA →
          </a>{" "}
          No purchase needed.
        </p>
      )}
      {b.averages && own?.[0] != null ? (
        <details open>
          <summary>Compare with {b.sample} participant reports</summary>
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
        Participant averages update every five eligible scores and aren’t
        representative of all UK B Corps. Return to this review for the latest
        comparison.
      </p>
      <p>
        <a href={challengePath + "#benchmark"}>Follow the benchmark</a> ·{" "}
        <a
          href={
            "mailto:?subject=Join%20The%20Great%20British%20Impact%20Challenge&body=" +
            encodeURIComponent(text)
          }
        >
          Invite another B Corp
        </a>{" "}
        ·{" "}
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.linkedin.com/sharing/share-offsite/?url=" +
            encodeURIComponent(challengeUrl)
          }
        >
          Share on LinkedIn
        </a>
      </p>
    </section>
  );
}
