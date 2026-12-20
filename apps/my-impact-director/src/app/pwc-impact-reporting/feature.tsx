import Image from "next/image";
import Link from "next/link";
import { publicPwcPath } from "@/lib/pwc-impact-cohort";
import { Trophy } from "./trophy";
import s from "./feature.module.css";

export function BenchmarkFeature() {
  return (
    <header className={s.feature}>
      <div className={s.wrap}>
        <div className={s.copy}>
          <p className={s.kicker}>
            <Trophy />
            Independent benchmark <span /> 2025 &amp; 2026
          </p>
          <h1>
            PwC Impact
            <br />
            Reporting <em>Scores</em>
          </h1>
          <p className={s.summary}>
            What makes an award-winning impact report? We’re reviewing public
            reports from 12 charities and social enterprises recognised at PwC’s
            Building Trust Awards.
          </p>
          <div className={s.actions}>
            <Link href={publicPwcPath}>
              Explore the scores
              <svg
                aria-hidden="true"
                width="23"
                height="23"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
              >
                <path d="M2 12H22M13 3l9 9-9 9" />
              </svg>
            </Link>
            <a href="#introduction">
              About My Impact Director <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
        <Image
          className={s.art}
          src="/brand/reporting-scores.webp"
          width={1600}
          height={1300}
          unoptimized
          preload
          alt=""
        />
      </div>
    </header>
  );
}
