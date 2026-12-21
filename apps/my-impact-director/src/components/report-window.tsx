"use client";
import { CustomerError } from "@/components/customer-error";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { publicPwcPath } from "@/lib/pwc-impact-cohort";
import s from "./report-window.module.css";

type Reference = { key: string; name: string; score: number };
const illustration = 70;
const tips = [
  "Go beyond attendance. Say what changed for the people who came.",
  "Give survey results context. Say how many people replied.",
  "Show one change you made in response to feedback.",
];

export function ReportWindow({
  festive,
  examples,
}: {
  festive: boolean;
  examples: Reference[];
}) {
  const [tip, select] = useState(0);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sheet.current;
    if (
      !el ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.open = "";
        observer.disconnect();
      },
      { threshold: 0.18 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div id="review-example" ref={sheet} className={s.preview}>
      {festive && (
        <div className={s.elf}>
          <span>Leave the hard work to me!</span>
          <Image
            src="/christmas-elf.webp"
            alt="A smiling elf offering a present"
            width={192}
            height={192}
            sizes="(max-width:760px) 125px, 180px"
          />
        </div>
      )}
      <div className={s.sheet}>
        <div className={s.title}>
          <Image src="/brand/excellence.png" alt="" width={64} height={64} />
          <div>
            <strong>Social Impact Excellence</strong>
            <span>Free Snapshot</span>
          </div>
        </div>
        <div className={s.results}>
          <div className={s.score}>
            <strong>Your score</strong>
            <div className={s.ring}>
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="45" />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  pathLength="100"
                  strokeDasharray={illustration + " 100"}
                />
              </svg>
              <b>{illustration}</b>
              <span>/ 100</span>
            </div>
            <small>Illustrative example</small>
          </div>
          <div className={s.compare}>
            <strong>How you compare</strong>
            <div className={s.sample}>
              <span>Example</span> <b>{illustration}</b>
              <i aria-hidden>
                <i style={{ width: illustration + "%" }} />
              </i>
            </div>
            {examples.map(({ key, name, score }) => (
              <Link
                key={key}
                href={publicPwcPath + "#" + key}
                aria-label={name + ", " + score + " out of 100. View review"}
              >
                <span>{name}</span> <b>{score}</b>
                <i aria-hidden>
                  <i style={{ width: score + "%" }} />
                </i>
              </Link>
            ))}
            {!examples.length && (
              <CustomerError message="Reference scores are currently unavailable."/>
            )}
          </div>
        </div>
        <div className={s.tips}>
          <strong>How to improve</strong>
          <button
            type="button"
            aria-controls="report-tip"
            onClick={() => select((tip + 1) % tips.length)}
          >
            Next tip →
          </button>
          <p id="report-tip" aria-live="polite" aria-atomic="true">
            <span>
              {tip + 1}/{tips.length}{" "}
            </span>
            {tips[tip]}
          </p>
        </div>
      </div>
    </div>
  );
}
