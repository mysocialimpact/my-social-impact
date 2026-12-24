import { ReportHelp } from "@/components/report-help";
import Image from "next/image";
import { africaProgress } from "@/lib/africa-challenge";
import { regions, type Region } from "@/lib/challenge-regions";
import { publicExamples, ukChallenge, type Example } from "@/lib/uk-challenge";
import { pwcCohort, publicPwcPath } from "@/lib/pwc-impact-cohort";
import { Brand } from "../pwc-impact-reporting/score";
import { PassItOn } from "@/components/challenge-journey";
import { ready } from "@/lib/reviews";
import { BritishHero, ReviewButton } from "./movement";
import s from "./british.module.css";

function Shelf({
  examples,
  african,
  festive,
}: {
  examples: Example[];
  african: boolean;
  festive: boolean;
}) {
  return (
    <section
      id="reports"
      className={s.shelf}
      data-season={festive ? "festive" : "regular"}
    >
      <div className={s.wrap}>
        <div className={s.editorial}>
          <div>
            <span className={s.ribbon}>
              {festive ? "A little Christmas challenge" : "Your challenge"}
            </span>
            <h2>
              {african
                ? "What can we learn from these UK reports?"
                : "How does your report compare with some of the UK’s best?"}
            </h2>
          </div>
          {festive && (
            <figure>
              <Image
                src="/carols.webp"
                alt="Rudolf singing carols"
                width={1254}
                height={1254}
                sizes="(max-width:700px) 25vw, 200px"
              />
              <figcaption>Deck the halls with boughs of holly!</figcaption>
            </figure>
          )}
        </div>
        <p>
          Three organisations recognised at PwC’s November 2026 Building Trust
          Awards.{" "}
          {african && "These examples sit outside the African benchmark."} Take
          inspiration. There’s no score to beat.
        </p>
        <div className={s.books}>
          {examples.map(({ key, score }) => {
            const org = pwcCohort.find((e) => e.key === key)!;
            return (
              <a key={key} href={publicPwcPath + "#" + key} data-book={key}>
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
        <div className={s.invite}>
          <ReviewButton>How does mine compare?</ReviewButton>
          <p className={s.footnote}>
            My Impact Director’s independent Social Impact Excellence scores for
            public 2024–25 reports. Award submissions may differ. PwC doesn’t
            endorse these scores or this challenge.
          </p>
        </div>
      </div>
    </section>
  );
}

export async function British({
  festive,
  requested,
  region,
}: {
  festive: boolean;
  requested?: string;
  region: Region;
}) {
  const african = region === "africa";
  const other = regions[african ? "uk" : "africa"];
  const { examples, progress } = african
    ? await Promise.all([
        publicExamples(),
        africaProgress().catch(() => null),
      ]).then(([{ examples }, progress]) => ({ examples, progress }))
    : await ukChallenge();
  return (
    <article className={s.page} data-region={region}>
      <BritishHero
        region={region}
        requested={requested}
        enabled={ready()}
        festive={festive}
        initial={progress}
      >
        <Shelf african={african} examples={examples} festive={festive} />
      </BritishHero>
      <ReportHelp digitalOnly />
      <div className={s.relay} id="pass-it-on">
        <PassItOn festive={festive} region={region} />
      </div>
      <footer className={s.note}>
        An independent My Impact Director initiative. No B Lab endorsement.{" "}
        <a href={other.path}>Explore {other.name} →</a>
      </footer>
    </article>
  );
}
