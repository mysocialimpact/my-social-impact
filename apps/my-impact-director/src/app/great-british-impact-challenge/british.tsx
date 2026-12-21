import Image from "next/image";
import { ukChallenge, type Example } from "@/lib/uk-challenge";
import { pwcCohort, publicPwcPath } from "@/lib/pwc-impact-cohort";
import { Brand } from "../pwc-impact-reporting/score";
import { PassItOn } from "@/components/challenge-journey";
import { ready } from "@/lib/reviews";
import { BritishHero, Movement } from "./movement";
import s from "./british.module.css";

function Shelf({ examples }: { examples: Example[] }) {
  return (
    <section id="reports" className={s.shelf}>
      <div className={s.wrap}>
        <div className={s.editorial}>
          <h2>How does your report compare with some of the UK’s best?</h2>
          <p>
            Recognised at PwC’s November 2026 Building Trust Awards. Take
            inspiration from these organisations. There’s no score to beat.
          </p>
        </div>
        <div className={s.books}>
          {examples.map(({ key, score }) => {
            const org = pwcCohort.find((e) => e.key === key)!;
            return (
              <a
                key={key}
                href={publicPwcPath + "#" + key}
                data-book={key}
                aria-label={
                  org.name +
                  " · " +
                  (score != null ? score + " out of 100 · " : "") +
                  "View review"
                }
              >
                <div className={s.cover}>
                  <Image
                    alt={org.name + " · " + org.title}
                    src={"/challenge/" + key + ".webp"}
                    width={key === "migrateful" ? 880 : 623}
                    height={key === "migrateful" ? 479 : 880}
                    sizes="(max-width:740px) 40vw, 24vw"
                  />
                </div>
                <div className={s.rating}>
                  <Brand id={key} name={org.name} />
                  <span>{org.winner ? "Winner" : "Highly commended"}</span>
                  {score == null ? (
                    <small>Score unavailable</small>
                  ) : (
                    <strong>
                      {Number(score.toFixed(2))}
                      <small> / 100</small>
                    </strong>
                  )}
                  <b>View review →</b>
                </div>
              </a>
            );
          })}
        </div>
        <p className={s.footnote}>
          My Impact Director’s independent Social Impact Excellence scores for
          public 2024–25 reports. Award submissions may differ. PwC doesn’t
          endorse these scores or this challenge.
        </p>
      </div>
    </section>
  );
}

export async function British({
  festive,
  requested,
}: {
  festive: boolean;
  requested?: string;
}) {
  const { examples, progress } = await ukChallenge();
  return (
    <article className={s.page} data-region="uk">
      <BritishHero requested={requested} enabled={ready()} festive={festive}>
        <section className={s.purpose}>
          <div className={s.wrap}>
            <div>
              <h2>Imagine if every organisation had an Impact Director.</h2>
              <p>
                Human-led. AI-powered. Expert advice and tools for every budget.
              </p>
            </div>
            <dl>
              <div>
                <dt>For you.</dt>
                <dd>See your strengths and where to improve.</dd>
              </div>
              <div>
                <dt>For us.</dt>
                <dd>
                  Help us meet our{" "}
                  <a href="/impact#partnerships">SDG 17 goals</a>.
                </dd>
              </div>
              <div>
                <dt>For everyone.</dt>
                <dd>Compare and learn from similar UK organisations.</dd>
              </div>
            </dl>
          </div>
        </section>
        <Shelf examples={examples} />
      </BritishHero>
      <Movement initial={progress} festive={festive} />
      <div className={s.relay} id="pass-it-on">
        <PassItOn festive={festive} region="uk" />
      </div>
      <footer className={s.note}>
        An independent My Impact Director initiative. No B Lab endorsement.{" "}
        <a href="/great-african-impact-challenge">
          Explore the Great African Impact Challenge →
        </a>
      </footer>
    </article>
  );
}
