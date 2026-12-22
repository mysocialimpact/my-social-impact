import { ReportHelp } from "@/components/report-help";
import { British } from "./british";
import type { Metadata } from "next";
import Image from "next/image";
import { ready } from "@/lib/reviews";
import { festiveChallenge } from "@/lib/challenge-season";
import { PassItOn } from "@/components/challenge-journey";
import { groupOf } from "@/lib/challenge";
import { regions, type Region } from "@/lib/challenge-regions";
import { benchmark } from "@/lib/challenge-store";
import { Dashboard } from "./dashboard";
import { CampaignHero } from "./hero";
import s from "./style.module.css";
export type Props = { searchParams: Promise<{ group?: string }> };
export async function metadataFor(
  region: Region,
  { searchParams }: Props,
): Promise<Metadata> {
  const { path, name: title } = regions[region],
    festive = region === "uk" && festiveChallenge();
  const { group } = await searchParams;
  const base = "https://www.myimpactdirector.com" + path;
  const url = new URL(base);
  if (group && group === groupOf(group)) url.searchParams.set("group", group);
  const description =
    "Five minutes. Everyone wins. A free Social Impact Excellence Snapshot for B Corps, social enterprises, NGOs and charities across " +
    (region === "uk" ? "the UK." : "Africa.");
  const images = [
    {
      url: base + (festive ? "-christmas.jpg" : ".jpg"),
      width: 1200,
      height: 630,
      type: "image/jpeg",
      alt:
        title +
        (festive
          ? ". An early Christmas gift inside. Father Christmas holds a wrapped present."
          : ". Five minutes. Everyone wins."),
    },
  ];
  const share = { title, description, images };
  return {
    title,
    description,
    alternates: { canonical: path },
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
export async function Campaign({
  region,
  searchParams,
}: Props & { region: Region }) {
  const other = regions.uk;
  if (region === "uk")
    return (
      <British
        requested={(await searchParams).group}
        festive={festiveChallenge()}
      />
    );
  const data = await benchmark(region).catch(() => null);
  return (
    <article className={s.page} data-region={region}>
      <CampaignHero
        region={region}
        requested={(await searchParams).group}
        enabled={ready()}
      />
      <section className={s.benefits}>
        <div className={s.story}>
          <div>
            <div className={s.label}>
              Your free Social Impact Excellence Snapshot
            </div>
            <h2>What you get.</h2>
            <ol>
              <li>A score across five pillars.</li>
              <li>Practical ways to improve your report.</li>
              <li>
                Compare with similar organisations as national and regional
                benchmarks grow.
              </li>
            </ol>
            <p>
              With your permission, verified scores help build anonymous
              benchmarks. Your report and individual results stay private unless
              you share them.
            </p>
          </div>
          <strong className={s.graphic}>
            5 pillars.
            <br />
            One digital review.
          </strong>
        </div>
      </section>
      <Dashboard region={region} initial={data} />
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
            Shared learning.
            <br />
            Wider access.
          </h2>
          <p>
            My Impact Director works across the UK and East Africa. We want
            every organisation to have access to impact intelligence and
            expertise. By sharing what works across Africa, we can learn from
            each other and build local partnerships.
          </p>
          <a href="/impact#partnerships">Our impact goals and progress →</a>
          <small>
            The content of this publication has not been approved by the United
            Nations and does not reflect the views of the United Nations or its
            officials or Member States.
          </small>
        </div>
      </section>
      <ReportHelp digitalOnly />
      <div className={s.relay} id="pass-it-on">
        <PassItOn festive={false} region={region} />
      </div>
      <footer className={s.note}>
        An independent My Impact Director initiative. No B Lab endorsement.{" "}
        <a href={other.path}>Explore {other.name} →</a>
      </footer>
    </article>
  );
}
