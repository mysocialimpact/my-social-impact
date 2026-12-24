"use client";

import { CustomerError } from "@/components/customer-error";
import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { useProgress } from "./use-progress";
import { audiences, groupOf, type Group, pillars } from "@/lib/challenge";
import { Consultation, UpgradeIntro, UltimateDetails } from "./ultimate";
import type { Progress } from "@/lib/uk-challenge";
import { Intake } from "@/components/intake";
import { Snow } from "@/components/challenge-gift";
import s from "./british.module.css";
import studio from "./style.module.css";

import type { africaProgress } from "@/lib/africa-challenge";
import type { Region } from "@/lib/challenge-regions";
type AfricanProgress = Awaited<ReturnType<typeof africaProgress>>;
const groups = Object.keys(audiences) as Group[];
function start() {
  document.getElementById("upload")?.scrollIntoView({ block: "center" });
  document.getElementById("hero-report-file")?.focus({ preventScroll: true });
}

export function ReviewButton({ children }: { children: ReactNode }) {
  return (
    <button type="button" className={s.cta} onClick={start}>
      {children} →
    </button>
  );
}

function Voucher({
  remaining,
  festive,
}: {
  remaining: number | null;
  festive: boolean;
}) {
  const available = remaining != null && remaining > 0;
  return (
    <section
      className={s.bonus}
      id="consultation-offer"
      aria-labelledby="bonus-title"
    >
      <div className={s.ticket}>
        <Image
          src="/brand/marcus-warry.jpg"
          alt="Marcus Warry ACA"
          width={440}
          height={550}
          sizes="(max-width: 680px) 85px, 155px"
        />
        <div className={s.giftCopy}>
          <span className={s.kicker}>
            {festive && available
              ? "A little extra Christmas present."
              : "Want to go a little deeper?"}
          </span>
          <UpgradeIntro />
        </div>
        <div className={s.stub}>
          <Consultation remaining={remaining} />
        </div>
        <UltimateDetails remaining={remaining} />
      </div>
    </section>
  );
}

export function BritishHero({
  requested,
  enabled,
  festive,
  children,
  initial,
  region,
}: {
  requested?: string;
  enabled: boolean;
  festive: boolean;
  children: ReactNode;
  initial: Progress | AfricanProgress | null;
  region: Region;
}) {
  const group = groupOf(requested);
  const data = useProgress(initial, region);
  const african = region === "africa";
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      !stage.current ||
      !window.IntersectionObserver ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-revealed", "true");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.3 },
    );
    stage.current
      .querySelectorAll("[data-book],[data-celebrate]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={stage}>
      <header>
        <div className={s.prologue}>
          <div className={s.wrap}>
            <strong>Great impact doesn’t need a great big budget.</strong>
            <span>
              No reporting team? You’re welcome here. We score your report,
              never the value of your work.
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
                {african ? (
                  <>
                    The African <br />
                    Impact{" "}
                  </>
                ) : (
                  <>
                    The Great <br />
                    British Impact{" "}
                  </>
                )}
                <br />
                <em>Challenge.</em>
              </h1>
              <h2>Five minutes. Everyone wins.</h2>
              <p>
                {festive && <>An early Christmas present. </>}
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
                  sizes="(max-width:820px) 33vw, 37vw"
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
                <strong>
                  {festive ? "Unwrap your score." : "Get your score."}{" "}
                  <span>For free.</span>
                </strong>
                <p>
                  Join for free. Get your Social Impact Excellence Snapshot and
                  compare your score. <b>No purchase needed.</b>
                </p>
              </div>
              <div className={studio.intake}>
                <Intake
                  challenge
                  region={region}
                  selection={requested === group ? [group] : []}
                  initialGroup={group}
                  hero
                  festive={festive}
                  enabled={enabled}
                />
              </div>
            </div>
            <p id="challenge-privacy" className={s.disclosure}>
              Your score stays private.{" "}
              {african
                ? "Only share verified scores in anonymous benchmarks if you choose to."
                : "Eligible scores automatically contribute to anonymous benchmarks."}
            </p>
          </div>
        </div>
      </header>
      <Voucher remaining={data?.remaining ?? null} festive={festive} />
      {children}
      <Movement african={african} data={data} festive={festive} />
    </div>
  );
}
function Movement({
  data: progress,
  african,
  festive,
}: {
  data: Progress | AfricanProgress | null;
  african: boolean;
  festive: boolean;
}) {
  const data = progress && "participants" in progress ? progress : null;
  const catalogue =
    progress && "catalogue" in progress ? progress.catalogue : null;
  const building = data?.comparable == null || data.comparable < data.milestone;
  return (
    <>
      <section
        className={s.movement}
        id="benchmark"
        aria-labelledby="challenge-so-far"
      >
        <div className={s.wrap}>
          {african ? (
            <>
              <div className={s.board}>
                <div>
                  <span className={s.live}>
                    Across Africa {catalogue && " · " + catalogue.asOf}
                  </span>
                  <h2 id="challenge-so-far">
                    How many B Corps have joined in?
                  </h2>
                  <p>
                    We want to reach every certified B Corp we’ve identified
                    across Africa and celebrate the work of the B Lab community.
                  </p>
                </div>
                {catalogue ? (
                  <div>
                    <dl className={s.figures}>
                      <div>
                        <dt>
                          Certified B Corps
                          <small>in our African catalogue</small>
                        </dt>
                        <dd>{catalogue.identified}</dd>
                      </div>
                      <div>
                        <dt>
                          Completed a free review
                          <small>verified B Corps who opted in</small>
                        </dt>
                        <dd>{catalogue.participating}</dd>
                      </div>
                    </dl>
                    <p>
                      Invitation and payment totals are unavailable. Joining is
                      free.
                    </p>
                    <details>
                      <summary>How we count</summary>
                      <p>
                        We count each certified organisation headquartered in
                        Africa once, using its{" "}
                        <a href="https://www.bcorporation.net/en-us/find-a-b-corp/">
                          B Lab directory profile
                        </a>
                        . This is our own catalogue. The official total may
                        differ.{" "}
                        {catalogue.checked &&
                          "Latest profile check · " + catalogue.checked + "."}
                      </p>
                      <p>
                        We only count completed reviews matched to those
                        organisations with benchmark consent. Invitations and
                        purchases never count as reviews.
                      </p>
                    </details>
                  </div>
                ) : (
                  <p>
                    Catalogue and participation figures are currently
                    unavailable.
                  </p>
                )}
              </div>
              <p className={s.building}>
                {progress?.averages ? (
                  <>
                    African benchmark ·{" "}
                    <strong>{progress.averages[0]}/100</strong> ·{" "}
                    {progress.sample} verified contributions · {progress.date}
                  </>
                ) : (
                  "We’ll share an African average once enough verified scores are available."
                )}
              </p>
            </>
          ) : (
            <>
              {" "}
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
                  <h2 id="challenge-so-far">
                    Who’s taking the challenge so far?
                  </h2>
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
                        {data.completed} completed reviews. We count each
                        account or guest session once. {data.count}{" "}
                        organisations identified by domain. Types can overlap.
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
                            " eligible historical reports, including independently scored public reports, plus eligible verified entries. One per document, same methodology. Web pages and provisional scores are excluded."}
                      </p>
                      <p>
                        Customers made a qualifying purchase on a challenge
                        report. Joining is free. The voluntary sample doesn’t
                        represent the whole UK.
                      </p>
                    </details>
                  </div>
                ) : (
                  <CustomerError message="Live figures are unavailable. We’ll check again shortly." />
                )}
              </div>
              {building ? (
                <p className={s.building}>
                  {festive
                    ? "Our New Year’s Eve goal is "
                    : "We’re building the benchmark. Our goal is "}
                  <strong>50 comparable reviews.</strong>{" "}
                  <a
                    href="#upload"
                    onClick={(e) => {
                      e.preventDefault();
                      start();
                    }}
                  >
                    Join the challenge ↑
                  </a>
                </p>
              ) : (
                data && (
                  <div className={s.building}>
                    We’ve reached our first 50 comparable reviews.{" "}
                    {data.averages ? (
                      <>
                        <strong>
                          Participant average {data.averages[0]}/100
                        </strong>{" "}
                        · {data.sample} verified UK contributions · {data.date}
                        <p>
                          {pillars
                            .map((p, i) => p + " " + data.averages![i + 1])
                            .join(" · ")}
                        </p>
                      </>
                    ) : (
                      "We’ll share participant averages once enough verified results are available."
                    )}
                  </div>
                )
              )}
            </>
          )}
          <div className={s.privacy}>
            <h3>
              Your results are private. <em>Our insights are anonymous.</em>
            </h3>
            <p>
              We share common challenges and good practice. No public league
              table.
            </p>
          </div>
        </div>
      </section>
      <section
        className={s.resolution}
        id="who"
        aria-labelledby="resolution-title"
      >
        <div className={s.wrap}>
          <div className={s.countdown} data-celebrate="">
            <span className={s.kicker}>
              {festive ? "Our New Year’s resolution" : "Our ambition for"}
            </span>
            <div className={s.digits} aria-label="2027" role="img">
              {["2", "0", "2", "7"].map((n, i) => (
                <span key={i} aria-hidden>
                  <b>{n}</b>
                </span>
              ))}
              <div className={s.burst} aria-hidden>
                {Array.from({ length: 28 }, (_, i) => (
                  <i
                    key={i}
                    style={{ transform: "rotate(" + (i * 360) / 28 + "deg)" }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className={s.ambition}>
            <h2 id="resolution-title">What if every single one took part?</h2>
            <p>
              {african
                ? "Based in Africa? Bring a draft or a published report. You don’t need B Corp certification."
                : "Let’s make impact reporting better for everyone in the UK."}
            </p>
          </div>
          {african ? (
            <dl className={s.sectors}>
              {groups.map((g) => (
                <div key={g}>
                  <dt>{g === "bcorp" ? "B Corps identified" : audiences[g]}</dt>
                  <dd>
                    {g === "bcorp" ? (catalogue?.identified ?? "—") : "Open"}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <>
              {" "}
              <dl className={s.sectors}>
                <div>
                  <dt>B Corps</dt>
                  <dd>3,000+</dd>
                </div>
                <div>
                  <dt>Social enterprises</dt>
                  <dd>≈100,000</dd>
                </div>
                <div>
                  <dt>Charities</dt>
                  <dd>≈200,000</dd>
                </div>
              </dl>
              <details>
                <summary>
                  Estimated UK sector sizes · Groups overlap · Sources
                </summary>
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
            </>
          )}
        </div>
      </section>
      <section className={s.mission}>
        <div className={s.wrap}>
          <div>
            <h2>
              Five minutes.
              <br />
              Everyone wins.
            </h2>
            <dl>
              <div>
                <dt>You.</dt>
                <dd>Spot strengths and ways to improve.</dd>
              </div>
              <div>
                <dt>Us.</dt>
                <dd>Meet our partnership goals.</dd>
              </div>
              <div>
                <dt>Everyone.</dt>
                <dd>
                  Learn from {african ? "an African" : "a shared UK"} benchmark.
                </dd>
              </div>
            </dl>
            <ReviewButton>Start my free review</ReviewButton>
          </div>
          <div className={s.purpose}>
            <h3>Imagine if every organisation had an Impact Director.</h3>
            <p>Human-led. AI-powered. Expert tools for every budget.</p>
            <a href="/impact#partnerships">
              <Image
                src="/impact/un-sdg-17.jpg"
                unoptimized
                width={466}
                height={466}
                alt="SDG 17 · Partnerships for the Goals"
              />
              <span>
                We plan to share open research and run workshops on how we
                define, manage, measure and report impact.{" "}
                <b>Track our SDG 17 goals →</b>
              </span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
