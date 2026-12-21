import Image from "next/image";
import { perspectives } from "@/lib/review-proposition";
import { designReviewPath } from "@/lib/service-journeys";
import {
  founding50Path,
  humanReviewPricePence,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import { money } from "@/lib/review-offers";
import s from "./ultimate.module.css";

const descriptions = {
  excellence:
    "Find clearer ways to show how you manage social impact, measure change and demonstrate results.",
  claims:
    "Check the evidence behind your claims and spot gaps or overstatements that could undermine trust.",
  report:
    "See how your layout, structure and visual storytelling help readers understand your impact.",
};

export function UpgradeIntro() {
  return (
    <>
      <h2 id="bonus-title">Ultimate AI · {money(ultimatePricePence)}</h2>
      <p>
        <strong>Optional upgrade.</strong> Three in-depth assessments using more
        advanced AI.
      </p>
    </>
  );
}

export function Consultation({ remaining }: { remaining: number | null }) {
  if (remaining === 0)
    return <p>All 50 complimentary reviews have been allocated.</p>;
  if (remaining == null)
    return <p>Check Founding 50 availability before upgrading.</p>;
  return (
    <>
      <p>
        The first 50 eligible organisations to upgrade get a{" "}
        <strong>free 30-minute report review with Marcus Warry ACA</strong>,
        normally {money(humanReviewPricePence)}.
      </p>
      <b>{remaining} of 50 left</b>
    </>
  );
}

export function UltimateDetails({ remaining }: { remaining: number | null }) {
  return (
    <details className={s.details}>
      <summary>
        What’s included?
        <span aria-hidden="true" />
      </summary>
      <div className={s.panel}>
        <p className={s.intro}>
          Ultimate AI uses a more advanced model than the free Snapshot. Get a
          score, supporting evidence and practical recommendations for each
          area.
        </p>
        <div className={s.methods}>
          {perspectives.map(({ id, logo, name, href }) => {
            const design = id === "report";
            return (
              <section key={id}>
                <Image
                  src={
                    design
                      ? "/brand/impact-design-review-dark.svg"
                      : "/brand/" + logo
                  }
                  alt=""
                  width={design ? 1200 : 120}
                  height={design ? 770 : 120}
                  sizes={design ? "115px" : "76px"}
                  className={design ? s.wide : undefined}
                />
                <h3>{name}</h3>
                <p>{descriptions[id]}</p>
                <a
                  href={design ? designReviewPath : href}
                  aria-label={"Learn more about " + name}
                >
                  Learn more →
                </a>
              </section>
            );
          })}
        </div>
        <p className={s.terms}>
          {remaining != null && remaining > 0 && (
            <>
              One per organisation, sitewide. Book in My Progress when all three
              assessments are ready.{" "}
            </>
          )}
          <a href={founding50Path}>Founding 50 terms →</a>
        </p>
      </div>
    </details>
  );
}
