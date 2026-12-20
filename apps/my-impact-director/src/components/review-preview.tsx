import { ScoreContext } from "./snapshot-path";
import Link from "next/link";
import type { ReviewPreviewData } from "@/lib/review-editorial";
import "./snapshot-results.css";

export function ScoreAreas({
  areas,
}: {
  areas: Pick<ReviewPreviewData["areas"][number], "name" | "percent">[];
}) {
  return (
    <ul className="review-dimensions" aria-label="Scores by assessment area">
      {areas.map(({ name, percent }) => (
        <li key={name}>
          <span>{name}</span>
          <strong>
            {percent === null ? (
              "Unscored"
            ) : (
              <>
                {percent}
                <small>/100</small>
              </>
            )}
          </strong>
          <div className="snapshot-meter" aria-hidden="true">
            <i style={{ width: (percent ?? 0) + "%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
export function ReviewPreview({
  data,
  perspective,
  href,
  upgradeHref,
}: {
  data: ReviewPreviewData;
  perspective: string;
  href: string;
  upgradeHref?: string;
}) {
  return (
    <article className="snapshot-reader companion-preview">
      <p className="snapshot-label">{perspective}</p>
      <h1>Your review is ready</h1>
      <p className="companion-note">{data.note}</p>
      <section aria-label="Report score" className="companion-score">
        {data.rating ? (
          <>
            <strong>
              {data.rating.percent}
              <small>/100</small>
            </strong>
            <b>{data.rating.label}</b>
          </>
        ) : (
          <b>Insufficient evidence to score</b>
        )}
        <p>Your report score for {perspective}.</p>
      </section>
      {data.areas?.length > 0 && (
        <div className="snapshot-scores">
          <ScoreAreas areas={data.areas} />
        </div>
      )}
      {perspective === "Social Impact Excellence" && <ScoreContext />}
      {!!data.strengths?.length && (
        <section className="preview-strengths">
          <h2>What you’re doing well</h2>
          {data.strengths.map((n) => (
            <p key={n.heading + n.detail}>
              <strong>{n.heading}</strong> · {n.detail}
            </p>
          ))}
        </section>
      )}
      <p>
        Open the findings, explore practical edits and see the passages behind
        your review.
      </p>
      <Link className="button primary" href={href}>
        See my full review
      </Link>
      <p className="fine-print">Free account. Your report is already here.</p>
      {upgradeHref && (
        <Link href={upgradeHref}>Sign in and explore Ultimate AI · £29 →</Link>
      )}
    </article>
  );
}
