import Image from "next/image";
import Link from "next/link";
import { regions, regionOf } from "@/lib/challenge-regions";
import { Spend } from "./spend";
import { audiences } from "@/lib/challenge";
import { festiveChallenge } from "@/lib/challenge-season";
import { requireFounderPage } from "@/lib/founder-page";
import { performanceReport } from "@/lib/bi/challenge-performance";
import s from "./performance.module.css";
export const metadata = {
  title: "Challenge performance",
  robots: { index: false, follow: false },
};
const periods = [0, 7, 30, 90];
const ratio = (n: number, base: number) =>
  base
    ? ((100 * n) / base).toLocaleString("en-GB", { maximumFractionDigits: 1 }) +
      "%"
    : "—";
const value = (n: number) => n.toLocaleString("en-GB");

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ days?: string; region?: string }>;
}) {
  await requireFounderPage("/founder/challenge");
  const requested = Number((await searchParams).days);
  const days = periods.includes(requested) ? requested : 0;
  const region = regionOf((await searchParams).region);
  const { name: campaignName, path: challengePath } = regions[region];
  const link = (d: number) =>
    "/founder/challenge?region=" + region + "&days=" + d;
  const festive = region === "uk" && festiveChallenge();
  const card = challengePath + (festive ? "-christmas.jpg" : ".jpg");
  const data = await performanceReport(days, region).catch(() => null);
  if (!data)
    return (
      <section className="section">
        <h1>{campaignName}</h1>
        <p role="alert">
          Campaign figures are unavailable. <a href={link(days)}>Try again</a>
        </p>
      </section>
    );
  const { path, all, ops } = data;
  const stages = [
    ["Landing page viewed", path.visits],
    ["Report selected", path.selected],
    ["Upload started", path.started],
    ["Review requested", path.received],
    ["Free review ready", path.completed],
    ["Results opened", path.opened],
    ["Pillar explored", path.explored],
  ] as const;
  return (
    <article className={s.report}>
      <header className={s.hero}>
        <div>
          <Link href="/founder">← Founder Dashboard</Link>
          <h1>Impact Challenges</h1>
          <p>{campaignName}</p>
          <a href={challengePath}>Landing page →</a>
          {" · "}
          <a href={card} download>
            Share image ↓
          </a>
        </div>
        <Image
          width={1200}
          height={630}
          unoptimized
          src={card}
          alt={campaignName}
        />
      </header>
      <div className={s.content}>
        <nav aria-label="Impact Challenges">
          <Link
            aria-current={region === "uk" ? "page" : undefined}
            href={"/founder/challenge?region=uk&days=" + days}
          >
            UK · Commercial pilot
          </Link>
          <Link
            aria-current={region === "africa" ? "page" : undefined}
            href={"/founder/challenge?region=africa&days=" + days}
          >
            Africa · Partnerships
          </Link>
          <Link href={"/founder/intelligence?view=challenge&region=" + region}>
            {region === "uk"
              ? "Review the ten invitations"
              : "Manage relationships"}{" "}
            →
          </Link>
        </nav>
        <h2>
          {region === "uk" ? "UK pilot" : "African partnerships"} · All time
        </h2>
        <p>
          {ops.drafts} drafts · {ops.approved} approved · {ops.sent} sent ·{" "}
          {ops.responses} replies · {ops.positive} positive ·{" "}
          {ops.relationships} invited organisations with relationship records
        </p>
        <nav aria-label="Campaign reporting period">
          {periods.map((n) => (
            <Link
              key={n}
              aria-current={days === n ? "page" : undefined}
              href={link(n)}
            >
              {n ? "Last " + n + " days" : "All time"}
            </Link>
          ))}
          <a href={link(days)}>Refresh</a>
        </nav>
        <div className={s.metrics}>
          {[
            ["Landing page views", value(path.visits)],
            ["Free reviews ready", value(path.completed)],
            ["Results opened", value(path.opened)],
            ["Visit to open", ratio(path.opened, path.visits)],
          ].map(([label, n]) => (
            <div key={label}>
              <b>{n}</b>
              {label}
            </div>
          ))}
        </div>
        {!path.visits && (
          <p>
            No landing page visits recorded for this period yet. Rates appear
            once there’s a sample.
          </p>
        )}
        <div className={s.split}>
          <section>
            <h2>From visit to review</h2>
            <p>
              Each visible page load counts once. Percentages show how many
              visits continued from the previous step.
            </p>
            {stages.map(([label, n], i) => (
              <div key={label} className={s.stage}>
                <div>
                  {label}
                  <b>{value(n)}</b>
                  <small>{i ? ratio(n, stages[i - 1][1]) : "Start"}</small>
                </div>
                <div aria-hidden>
                  <span
                    style={{
                      width: (path.visits ? (100 * n) / path.visits : 0) + "%",
                    }}
                  />
                </div>
              </div>
            ))}
            <p>
              Reloads count as new visits. Only reviews linked to a recorded
              visit appear here. Opening a review means its results were
              displayed.
            </p>
          </section>
          <section>
            <h2>Inside the review</h2>
            <p>
              Each of the {all.completed} completed reviews counts once per
              action. Sharing clicks don’t confirm delivery.
            </p>
            <dl>
              {(
                [
                  ["Opened a pillar", all.pillar],
                  ["Scrolled to findings", all.findings],
                  ["Saw peer comparison", all.compare],
                  ["Clicked live progress", all.benchmark],
                  ["Reopened after 30 minutes", all.returned],
                  ["Clicked email invitation", all.email],
                  ["Copied an invitation link", all.copied],
                  ["Clicked LinkedIn share", all.linkedin],
                  ["Clicked Founding 50 offer", all.offer],
                ] as const
              ).map(([label, n]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value(n)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <section className={s.breakdown}>
          <h2>Costs and conversion</h2>
          <p>
            Recorded acquisition spend ·{" "}
            {ops.acquisition !== null
              ? "£" + Number(ops.acquisition).toFixed(2)
              : "No costs logged"}{" "}
            · Cost per paid upgrade ·{" "}
            {all.upgrades && ops.acquisition !== null
              ? "£" + (Number(ops.acquisition) / all.upgrades).toFixed(2)
              : "—"}
          </p>
          <p>
            AI processing ·{" "}
            {ops.ai !== null
              ? "US$" + Number(ops.ai).toFixed(6)
              : "No recorded spend"}{" "}
            {ops.partial && "(partial)"}. Includes upgrades on reports submitted
            in this period.
          </p>
          <Spend key={region} region={region} />
          <h2>Reviews by first selected type</h2>
          <p>
            All submissions in this period, including those without a recorded
            visit. Only verified organisations count towards public
            participation.
          </p>
          <div>
            <table>
              <thead>
                <tr>
                  {[
                    "Group",
                    "Requested",
                    "Ready",
                    "Opened",
                    "Verified",
                    "Failed",
                  ].map((k) => (
                    <th key={k}>{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(audiences).map(([key, label]) => {
                  const row = data.groups.find((x) => x.cohort === key);
                  return (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      {(
                        [
                          "received",
                          "completed",
                          "opened",
                          "verified",
                          "failed",
                        ] as const
                      ).map((k) => (
                        <td key={k}>{value(row?.[k] ?? 0)}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p>
            {all.upgrades} paid £29 upgrades · {all.places} Founding 50 places ·{" "}
            {all.bookings} confirmed meetings · {all.feedback} reviews with
            feedback
          </p>
          <Link
            className={s.button}
            href={"/founder/intelligence?view=challenge&region=" + region}
          >
            View invitations, verification, costs and bookings →
          </Link>
          <p>
            Activity is attributed to the original visit or submission date.
            Browser tracking starts with this feature. No earlier visits or
            opens were estimated.
          </p>
        </section>
      </div>
    </article>
  );
}
