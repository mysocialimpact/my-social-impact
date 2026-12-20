import type { Metadata } from "next";
import { Intake } from "@/components/intake";
import { Snow } from "@/components/challenge-gift";
import { ready } from "@/lib/reviews";
import { festiveChallenge } from "@/lib/challenge-season";

import { PassItOn } from "@/components/challenge-journey";
import Image from "next/image";
import {
  groupOf,
  groups,
  challengePath,
  challengeUrl,
  campaignName,
} from "@/lib/challenge";
import { benchmark } from "@/lib/challenge-store";
import { Dashboard } from "./dashboard";
import s from "./style.module.css";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ group?: string }> };

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const festive = festiveChallenge();
  const { group } = await searchParams;
  const url = new URL(challengeUrl);
  if (group && group === groupOf(group)) url.searchParams.set("group", group);
  const image = {
    url: challengeUrl + (festive ? "-christmas.jpg" : ".jpg"),
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: festive
      ? "The Great British Impact Challenge. An early Christmas gift inside. Father Christmas holds a green Christmas present with a gold bow."
      : "The Great British Impact Challenge. Five minutes. Everyone wins.",
  };
  const description =
    "Five minutes. Everyone wins. A free Social Impact Excellence review for UK B Corps, social enterprises and charities. Help build a benchmark for your peers.";
  const share = { title: campaignName, description, images: [image] };
  return {
    title: campaignName,
    description,
    alternates: { canonical: challengePath },
    openGraph: {
      ...share,
      type: "website",
      url,
      siteName: "My Impact Director",
      locale: "en_GB",
    },
    twitter: { ...share, card: "summary_large_image" },
  };
}

export default async function Challenge({ searchParams }: Props) {
  const group = groupOf((await searchParams).group);
  const festive = festiveChallenge();
  const data = await benchmark(group).catch(() => null);
  return (
    <article className={s.page}>
      <header className={s.hero}>
        {festive && <Snow />}
        <div className={s.inside}>
          <div className={s.lead}>
            <div className={s.label}>
              {group === "bcorp"
                ? festive
                  ? "A Christmas gift for every UK B Corp"
                  : "For every UK B Corp"
                : "Passed to you · " + groups[group]}
            </div>
            <h1>
              The Great
              <br />
              British Impact
              <br />
              <span>Challenge.</span>
            </h1>
            <h2>Five minutes. Everyone wins.</h2>
            <p>
              Get a free Social Impact Excellence review. Help build the{" "}
              {group === "bcorp" ? "UK B Corp" : groups[group].toLowerCase()}{" "}
              benchmark.
            </p>
            <a className={s.down} href="#benchmark">
              See live progress ↓
            </a>
          </div>
          <div className={s.intake}>
            <Intake
              challenge
              initialGroup={group}
              festive={festive}
              hero
              enabled={ready()}
            />
            <p>
              Private by default. <a href="/review">Review without joining</a>
            </p>
          </div>
        </div>
      </header>
      <section className={s.story}>
        <div>
          <div className={s.label}>Your free AI review</div>
          <h2>{festive ? "What’s inside?" : "What you get."}</h2>
          <ol>
            <li>Your score across five pillars.</li>
            <li>Practical ways to improve.</li>
            <li>A comparison with your peers as the benchmark grows.</li>
          </ol>
          <p>
            Only anonymous averages go public. Your PDF and score stay private
            unless you choose to share them.
          </p>
        </div>
        {festive ? (
          <figure>
            <Image
              src="/father-christmas-gift.webp"
              alt="Father Christmas with a green Christmas present tied with a gold bow"
              width={1254}
              height={1254}
              sizes="(max-width:760px) 70vw, 33vw"
            />
            <figcaption>
              Don’t worry, you don’t have to sit on my knee!
            </figcaption>
          </figure>
        ) : (
          <strong>
            5 pillars.
            <br />
            One PDF.
          </strong>
        )}
      </section>
      <Dashboard group={group} initial={data} />
      <section className={s.bonus}>
        <div>
          {festive && (
            <figure>
              <Image
                src="/carols.webp"
                alt="Rudolf, the red-nosed reindeer, singing from his carol book"
                width={1254}
                height={1254}
                sizes="(max-width:760px) 72vw, 33vw"
              />
              <figcaption>Deck the halls with boughs of holly!</figcaption>
              <b aria-hidden>♫</b>
              <b aria-hidden>♪</b>
            </figure>
          )}
          <div>
            {group === "bcorp" ? (
              <>
                <div className={s.label}>UK B Corps only</div>
                <h2>
                  First 50 in.
                  <br />
                  30 minutes free.
                </h2>
                <p>
                  The first 50 verified UK B Corps to complete a review get a
                  consultation with Marcus Warry ACA. One per organisation. No
                  purchase needed.
                </p>
                <a href="#upload" className={s.join}>
                  Join the challenge ↑
                </a>
                <small>
                  Separate from the{" "}
                  <a href="/founding-50">paid Founding 50 offer</a>.
                </small>
              </>
            ) : (
              <>
                <div className={s.label}>One invitation at a time</div>
                <h2>
                  One report.
                  <br />
                  One more invite.
                </h2>
                <p>
                  Know a charity, social enterprise or UK B Corp that could use
                  a second pair of eyes? Pass the free review on. Each group
                  gets its own benchmark.
                </p>
                <a href="#upload" className={s.join}>
                  Join the challenge ↑
                </a>
              </>
            )}
          </div>
        </div>
      </section>
      <section className={s.goals}>
        <Image
          src="/impact/un-sdg-17.jpg"
          width={466}
          height={466}
          unoptimized
          alt="SDG 17 — Partnerships for the Goals"
        />
        <div>
          <div className={s.label}>SDG 17 · Partnerships for the Goals</div>
          <h2>
            {festive ? "Here’s to 2027." : "Our goal for 2027."}
            <br />
            Better impact, together.
          </h2>
          {festive && (
            <p>
              Our New Year’s resolution? Show the difference we make, and how we
              know.
            </p>
          )}
          <p>
            We’re transparent about our impact goals. Each review helps us work
            towards SDG 17. In 2027 we’ll publish open insights on how UK
            organisations define, measure, manage and report social impact.
          </p>
          <a href="/impact#partnerships">Explore our goals and progress →</a>
          <small>
            The content of this publication has not been approved by the United
            Nations and does not reflect the views of the United Nations or its
            officials or Member States.
          </small>
        </div>
      </section>
      <div className={s.relay}>
        <PassItOn festive={festive} />
      </div>
      <footer className={s.note}>
        An independent My Impact Director initiative supporting SDG 17. No B Lab
        endorsement.
      </footer>
    </article>
  );
}
