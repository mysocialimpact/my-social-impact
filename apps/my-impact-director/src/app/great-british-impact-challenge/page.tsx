import type { Metadata } from "next";
import { Intake } from "@/components/intake";
import { Snow } from "@/components/challenge-gift";
import { ready } from "@/lib/reviews";
import { festiveChallenge } from "@/lib/challenge-season";

import { PassItOn } from "@/components/challenge-journey";
import Image from "next/image";
import {
  groupOf,
  audiences,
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
      ? "The Great British Impact Challenge. An early Christmas gift for B Corps, social enterprises, NGOs and charities. Father Christmas holds a wrapped present."
      : "The Great British Impact Challenge. Five minutes. Everyone wins.",
  };
  const description =
    "Five minutes. Everyone wins. A free Social Impact Excellence Snapshot for UK B Corps, social enterprises, NGOs and charities.";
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
  const requested = (await searchParams).group;
  const group = groupOf(requested);
  const festive = festiveChallenge();
  const data = await benchmark(group).catch(() => null);
  return (
    <article className={s.page}>
      <header className={s.hero}>
        {festive && <Snow />}
        <div className={s.inside}>
          <div className={s.lead}>
            <div className={s.label}>
              {festive ? "A Christmas gift for" : "A free review for"}
            </div>
            <ul className={s.audiences} aria-label="Who can take part">
              {Object.entries(audiences).map(([key, name]) => (
                <li key={key}>{name}</li>
              ))}
            </ul>
            <h1>
              The Great
              <br />
              British Impact
              <br />
              <span>Challenge.</span>
            </h1>
            <h2>Five minutes. Everyone wins.</h2>
            <p>
              Get a free Social Impact Excellence Snapshot of your impact
              report. See what’s working and where to improve.
            </p>
            <a className={s.down} href="#benchmark">
              See live progress ↓
            </a>
          </div>
          <div className={s.intake}>
            <Intake
              challenge
              initialGroup={group}
              chooseGroup={requested !== group}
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
            <li>
              A comparison with your peers as your group’s benchmark grows.
            </li>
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
      <Dashboard group={group} initial={data} festive={festive} />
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
