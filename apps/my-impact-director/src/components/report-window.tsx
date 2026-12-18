"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { claimsCode } from "@/lib/impact-frameworks";
import { designReviewPath } from "@/lib/service-journeys";
import s from "@/app/director.module.css";
const lenses = [
  {
    name: "Social Impact Excellence",
    logo: "excellence.png",
    link: "/social-impact-excellence",
    title: "The evidence",
    note: "The attendance figure doesn’t tell us what changed.",
    edit: "After six weeks, 62 of 80 respondents felt less isolated.",
  },
  {
    name: "Social Impact Claims Code",
    logo: "claims-code.png",
    link: claimsCode.path,
    title: "The claim",
    note: "“Everyone” is a bigger claim than the survey supports.",
    edit: "Of 80 respondents, 62 reported feeling less isolated.",
  },
  {
    name: "The Impact Design Review",
    logo: "impact-design-review-transparent.png",
    link: designReviewPath,
    title: "The design",
    note: "The outcome gets lost in a long paragraph.",
    edit: "62 of 80",
    caption: "respondents felt less isolated after six weeks.",
  },
];
export function ReportWindow() {
  const [index, select] = useState(0),
    [after, revise] = useState(false);
  const lens = lenses[index];
  return (
    <div className={s.window} id="review-example">
      <div
        className={s.logos}
        role="group"
        aria-label="Explore the three reviews"
      >
        {lenses.map(({ name, logo }, i) => (
          <button
            key={name}
            aria-pressed={i === index}
            onClick={() => {
              select(i);
              revise(false);
            }}
          >
            <Image
              src={"/brand/" + logo}
              alt={name}
              width={170}
              height={120}
              sizes="(max-width:760px) 24vw, 140px"
            />
          </button>
        ))}
      </div>
      <div className={s.result}>
        <div className={s.bar}>
          <span>{index === 0 ? "Free Snapshot" : "Premium review"}</span>
          <span>Fictional example</span>
        </div>
        <div aria-live="polite">
          <Link href={lens.link}>{lens.name} →</Link>
          {index === 0 && (
            <div className={s.score}>
              <div>
                <b>65</b> / 100
              </div>
              <div>
                <div className={s.scale}>
                  <i />
                </div>
                Illustrative report score
              </div>
            </div>
          )}
          <p>
            <strong>{lens.title}.</strong> {lens.note}
          </p>
          <blockquote>
            {after ? (
              <>
                {lens.edit}
                {lens.caption && <small>{lens.caption}</small>}
              </>
            ) : index === 1 ? (
              "“We ended isolation for everyone.”"
            ) : index === 0 ? (
              "“100 people came to our sessions.”"
            ) : (
              "“We ran six weekly sessions with 100 people, of whom 80 gave feedback and 62 felt less isolated.”"
            )}
          </blockquote>
        </div>
        <button
          className={s.edit}
          onClick={() => revise(!after)}
          aria-pressed={after}
        >
          {after ? "Show original" : "Try the suggested edit"}{" "}
          <span aria-hidden="true">{after ? "↶" : "↗"}</span>
        </button>
      </div>
    </div>
  );
}
