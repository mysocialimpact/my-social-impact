"use client";
import Image from "next/image";
import { useProgress } from "./use-progress";
import { useState, type ReactNode } from "react";
import { audiences, groupOf, type Group, pillars } from "@/lib/challenge";
import { founding50Path } from "@/lib/founding-50-copy";
import type { Progress } from "@/lib/uk-challenge";
import { Intake } from "@/components/intake";
import { Snow } from "@/components/challenge-gift";
import s from "./british.module.css";
import studio from "./style.module.css";

const groups = Object.keys(audiences) as Group[];
const sizes = { bcorp: "3,000+", enterprise: "≈100,000", charity: "≈200,000" };
function start() {
  document.getElementById("upload")?.scrollIntoView({ block: "center" });
  document.getElementById("hero-report-file")?.focus({ preventScroll: true });
}
export function BritishHero({
  requested,
  enabled,
  festive,
  children,
}: {
  requested?: string;
  enabled: boolean;
  festive: boolean;
  children: ReactNode;
}) {
  const group = groupOf(requested);
  const [types, select] = useState<Group[]>(requested === group ? [group] : []);
  return (
    <>
      <header>
        <div className={s.prologue}>
          <div className={s.wrap}>
            <strong>Great impact doesn’t need a great big budget.</strong>
            <span>
              No reporting team? You’re welcome here. Your score reflects your
              report, never the value of your work.
            </span>
          </div>
        </div>
        <div className={s.stage}>
          {festive && <Snow />}
          <div className={s.wrap}>
            <div className={s.lead}>
              <a href="#who" className={s.audience}>
                B Corps <i /> Social enterprises <i /> NGOs &amp; charities
              </a>
              <h1>
                The Great
                <br />
                British Impact
                <br />
                <em>Challenge.</em>
              </h1>
              <h2>Five minutes. Everyone wins.</h2>
              <p>
                {festive ? "An early Christmas present. " : ""}
                <strong>A free review of your impact report.</strong>
              </p>
            </div>
            {festive ? (
              <figure className={s.santa}>
                <Image
                  src="/father-christmas-gift.webp"
                  width={1254}
                  height={1254}
                  alt="Father Christmas offering a wrapped present"
                  preload
                  sizes="(max-width: 740px) 33vw, 40vw"
                />
                <figcaption>No need to sit on my knee.</figcaption>
              </figure>
            ) : (
              <div className={s.year}>
                20
                <br />
                27<span>.</span>
              </div>
            )}
            <div className={s.desk}>
              <div className={s.how}>
                <strong>Your score stays private.</strong>
                <p>
                  See your Social Impact Excellence score. Sign in free for the
                  full review. No purchase needed.
                </p>
              </div>
              <div className={studio.intake}>
                <Intake
                  challenge
                  region="uk"
                  selection={types}
                  initialGroup={group}
                  hero
                  festive={festive}
                  enabled={enabled}
                />
              </div>
            </div>
          </div>
        </div>
      </header>
      {children}
      <section className={s.who} id="who">
        <div className={s.wrap}>
          <div className={s.editorial}>
            <h2>Who’s it for?</h2>
            <p>Choose all that apply. These UK sectors overlap.</p>
          </div>
          <div className={s.groups}>
            {groups.map((k) => {
              const picked = types.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={picked}
                  onClick={() =>
                    select(
                      picked ? types.filter((t) => t !== k) : [...types, k],
                    )
                  }
                >
                  <b>{audiences[k]}</b>
                  <span>{sizes[k]}</span>
                  <small>
                    {k === "charity" ? "UK charities" : "in the UK"}
                  </small>
                  <i aria-hidden>{picked ? "✓" : "+"}</i>
                </button>
              );
            })}
          </div>
          <div className={s.sourceRow}>
            <details>
              <summary>Estimated UK sector sizes · Sources</summary>
              <p>
                These groups overlap. The figures describe sector size, not
                participation targets. See{" "}
                <a href="https://bcorporation.uk/">B Lab UK</a>,{" "}
                <a href="https://www.socialenterprise.org.uk/all-about-social-enterprise/">
                  Social Enterprise UK
                </a>{" "}
                and charity registers for{" "}
                <a href="https://register-of-charities.charitycommission.gov.uk/en/sector-data">
                  England and Wales
                </a>
                , <a href="https://www.oscr.org.uk/">Scotland</a> and{" "}
                <a href="https://www.charitycommissionni.org.uk/charity-search/">
                  Northern Ireland
                </a>
                .
              </p>
            </details>
            <button type="button" className={s.cta} onClick={start}>
              Start my free review ↑
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export function Movement({
  initial,
  festive,
}: {
  initial: Progress | null;
  festive: boolean;
}) {
  const data = useProgress(initial, "uk");
  const building = data?.comparable == null || data.comparable < data.milestone;
  return (
    <>
      <section
        className={s.movement}
        id="benchmark"
        aria-labelledby="challenge-so-far"
      >
        <div className={s.wrap}>
          <div className={s.board}>
            <div>
              <span className={s.live}>
                {data
                  ? "Live UK figures · " +
                    new Intl.DateTimeFormat("en-GB", {
                      timeZone: "UTC",
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }).format(new Date(data.asOf))
                  : "UK figures"}
              </span>
              <h2 id="challenge-so-far">Who’s taking the challenge so far?</h2>
              <p>
                {building
                  ? festive
                    ? "We’ve just launched. Be a founding participant."
                    : "Be a founding participant."
                  : "Every review adds a new perspective."}
              </p>
            </div>
            {data ? (
              <div>
                <dl className={s.figures}>
                  <div>
                    <dt>
                      Challenge participants
                      <small>completed a free review</small>
                    </dt>
                    <dd>{data.participants}</dd>
                  </div>
                  <div>
                    <dt>
                      Comparable reviews{" "}
                      <small>
                        {data.historic == null
                          ? "including historical reviews"
                          : data.historic + " from earlier reports"}
                      </small>
                    </dt>
                    <dd>{data.comparable ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>
                      £29 Ultimate AI customers
                      <small>upgraded through the challenge</small>
                    </dt>
                    <dd>{data.customers}</dd>
                  </div>
                </dl>
                <details>
                  <summary>What we count</summary>
                  <p>
                    {data.completed} completed reviews. We count each account or
                    guest session once. {data.count} organisations identified by
                    domain. Types can overlap.
                  </p>
                  <p>
                    {groups
                      .map((k) => data.types[k] + " " + audiences[k])
                      .join(" · ")}
                  </p>
                  <p>
                    {data.historic == null
                      ? "The historical count is unavailable."
                      : data.historic +
                        " eligible historical reports, including independently scored public reports, plus verified opt-ins. One per document, same methodology. Web pages and provisional scores are excluded."}
                  </p>
                  <p>
                    Customers made a qualifying purchase on a challenge report.
                    Joining is free. The voluntary sample doesn’t represent the
                    whole UK.
                  </p>
                </details>
              </div>
            ) : (
              <p>Live figures are unavailable. We’ll check again shortly.</p>
            )}
          </div>
          {building ? (
            <p className={s.building}>
              We’re building the benchmark. Our goal is{" "}
              <strong>50 comparable reviews.</strong>{" "}
              <a href="#reports">See three examples ↑</a>
            </p>
          ) : (
            data && (
              <div className={s.building}>
                We’ve reached our first 50 comparable reviews.{" "}
                {data.averages ? (
                  <>
                    <strong>Participant average {data.averages[0]}/100</strong>{" "}
                    · {data.sample} verified UK opt-ins · {data.date}
                    <p>
                      {pillars
                        .map((p, i) => p + " " + data.averages![i + 1])
                        .join(" · ")}
                    </p>
                  </>
                ) : (
                  "We’ll share participant averages once enough verified organisations opt in."
                )}
              </div>
            )
          )}
          <div className={s.privacy}>
            <h3>
              Your individual results are private.
              <br />
              <em>Our collective insights are anonymous.</em>
            </h3>
            <p>
              Opt in to help us spot common challenges and share good practice.
              No public league table.{" "}
              <a href="/privacy#challenge">Your choices →</a>
            </p>
          </div>
        </div>
      </section>
      <section className={s.plan}>
        <div className={s.wrap}>
          {festive && (
            <div>
              <span>Christmas</span>
              <h3>Join the challenge.</h3>
              <p>Get your free review.</p>
            </div>
          )}
          {festive && (
            <div>
              <span>New Year’s Eve</span>
              <h3>Our first milestone.</h3>
              <p>
                {building
                  ? "Help us reach 50 comparable reviews."
                  : "50 comparable reviews reached."}
              </p>
            </div>
          )}
          <div>
            <span>2027 · Our resolution</span>
            <h3>Better reporting for everyone.</h3>
            <p>
              Every UK B Corp, social enterprise, charity and NGO is invited.
              We’ll share what works through open research and workshops.
            </p>
          </div>
          <a className={s.sdg} href="/impact#partnerships">
            <Image
              src="/impact/un-sdg-17.jpg"
              unoptimized
              width={466}
              height={466}
              alt="SDG 17 · Partnerships for the Goals"
            />
            <span>
              SDG 17 · Partnerships for the Goals. Our goal is to work together
              to improve how we define, manage, measure and report social
              impact. <b>Track our goals →</b>
            </span>
          </a>
        </div>
      </section>
      <section id="consultation-offer" className={s.extra}>
        <div className={s.wrap}>
          {festive && (
            <figure>
              <Image
                src="/carols.webp"
                alt="Rudolf singing carols"
                width={1254}
                height={1254}
                sizes="(max-width:740px) 34vw, 20vw"
              />
              <figcaption>Deck the halls with boughs of holly!</figcaption>
            </figure>
          )}
          <div>
            <b>
              {festive && data?.remaining !== 0
                ? "A little extra Christmas present"
                : "Optional upgrade"}
            </b>
            <h2>Ultimate AI · £29</h2>
            <p>
              Optional upgrade. Three digital reports covering Social Impact
              Claims Code, Social Impact Excellence and The Impact Design
              Review.
            </p>
          </div>
          <div>
            {data?.remaining === 0 ? (
              <p>All 50 complimentary reviews have been allocated.</p>
            ) : (
              <>
                <p>
                  The first 50 eligible organisations to upgrade get a{" "}
                  <b>free 30-minute report review with Marcus Warry ACA</b>,
                  normally £150. Book when all three reports are ready.
                </p>
                <strong>
                  {data?.remaining == null
                    ? "Check availability before upgrading."
                    : data.remaining +
                      " of 50 places left sitewide · One per organisation"}
                </strong>
              </>
            )}
            <a href={founding50Path}>Founding 50 eligibility →</a>
          </div>
        </div>
      </section>
    </>
  );
}
