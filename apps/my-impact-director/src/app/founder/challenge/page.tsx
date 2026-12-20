import Image from "next/image";
import Link from "next/link";
import { campaignName, challengePath, audiences } from "@/lib/challenge";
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
  searchParams: Promise<{ days?: string }>;
}) {
  await requireFounderPage("/founder/challenge");
  const requested = Number((await searchParams).days);
  const days = periods.includes(requested) ? requested : 0;
  const festive = festiveChallenge();
  const card = challengePath + (festive ? "-christmas.jpg" : ".jpg");
  const data = await performanceReport(days).catch(() => null);
  if (!data)
    return (
      <section className="section">
        <h1>{campaignName}</h1>
        <p role="alert">
          Campaign figures are unavailable.{" "}
          <a href="/founder/challenge">Try again</a>
        </p>
      </section>
    );
  const { path, all } = data;
  const stages = [
    ["Landing page viewed", path.visits],
    ["PDF selected", path.selected],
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
          <h1>
            {festive ? "The Great British Christmas Challenge" : campaignName}
          </h1>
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
        <nav aria-label="Campaign reporting period">
          {periods.map((n) => (
            <Link
              key={n}
              aria-current={days === n ? "page" : undefined}
              href={n ? "/founder/challenge?days=" + n : "/founder/challenge"}
            >
              {n ? "Last " + n + " days" : "All time"}
            </Link>
          ))}
          <a
            href={
              days ? "/founder/challenge?days=" + days : "/founder/challenge"
            }
          >
            Refresh
          </a>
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
          <h2>Reviews by group</h2>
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
            href="/founder/intelligence?view=challenge"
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
