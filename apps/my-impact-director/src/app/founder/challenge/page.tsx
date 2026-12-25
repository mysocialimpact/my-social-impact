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
  const { path, all, ops, gifts, email } = data;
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
        <section
          className={s.breakdown}
          id="email-outreach"
          aria-labelledby="email-outreach-heading"
        >
          <h2 id="email-outreach-heading">Email outreach</h2>
          {email ? (
            <>
              <p>
                {email.totals.drafts} tracked drafts · {email.totals.sent} sent
                · {email.totals.visits} links visited ·{" "}
                {email.totals.eligible
                  ? value(email.totals.opens) + " email images loaded"
                  : "Open tracking unavailable"}
              </p>
              <p>
                Visits are recorded when the challenge page is visible. A visit
                or image load belongs to the message and can come from anyone
                who received or was forwarded it. Image tracking requires
                recorded consent.
              </p>
              {email.messages.length > 0 && (
                <div>
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Recipients</th>
                        <th scope="col">Sent</th>
                        <th scope="col">Link visited</th>
                        <th scope="col">Email image loaded</th>
                      </tr>
                    </thead>
                    <tbody>
                      {email.messages.map((message, index) => (
                        <tr key={index}>
                          <td>{message.label}</td>
                          <td>{message.sent ? "Yes" : "Draft"}</td>
                          <td>{message.visited ? "Yes" : "—"}</td>
                          <td>
                            {message.image_loaded
                              ? "Yes"
                              : message.can_open
                                ? "—"
                                : "Unavailable"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <p>Email outreach figures are unavailable.</p>
          )}
        </section>
        {!path.visits && (
          <p>
            No landing page visits recorded for this period yet. Rates appear
            once there’s a sample.
          </p>
        )}
        {region === "uk" && (
          <section className={s.elves} id="elves">
            <header>
              <Image src="/christmas-elf.webp" width={92} height={92} alt="" />
              <div>
                <h2>Christmas elves</h2>
                <span>
                  Gift links created{" "}
                  {days
                    ? "in the last " + days + " days"
                    : "since tracking began"}
                </span>
              </div>
            </header>
            {gifts ? (
              <>
                <div className={s.metrics}>
                  {(
                    [
                      ["Became elves", gifts.all.elves],
                      ["Started sharing", gifts.all.sharers],
                      ["Elves whose gift was opened", gifts.all.reached],
                      ["New organisations reviewed", gifts.all.completed],
                    ] as const
                  ).map(([label, n]) => (
                    <div key={label}>
                      <b>{value(n)}</b>
                      {label}
                    </div>
                  ))}
                </div>
                <p>
                  <strong>
                    {value(gifts.all.verified)} of {value(gifts.all.completed)}{" "}
                    new organisations verified.
                  </strong>{" "}
                  We count a new UK organisation once, by website domain, when
                  it completes its first free review through the gift link.
                  Opening a share tool doesn’t confirm delivery.
                </p>
                <details>
                  <summary>Where gifts came from and how we count them</summary>
                  <div className={s.channels}>
                    <table>
                      <thead>
                        <tr>
                          <th>Source</th>
                          <th>Sharers</th>
                          <th>Opened</th>
                          <th>Reviews</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(
                          [
                            ["Landing page", "page"],
                            ["After the score", "result"],
                            ["Email", "email"],
                            ["LinkedIn", "linkedin"],
                            ["Copied link", "copied"],
                          ] as const
                        ).map(([label, key]) => {
                          const stats =
                            gifts.sources.find((x) => x.source === key) ??
                            gifts.channels.find((x) => x.channel === key);
                          return (
                            <tr key={key}>
                              <th scope="row">{label}</th>
                              <td>{value(stats?.sharers ?? 0)}</td>
                              <td>{value(stats?.opened ?? 0)}</td>
                              <td>{value(stats?.completed ?? 0)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <p>
                    One elf per account or guest session that selects “Count me
                    in”. Separate devices can count twice. Sharing means opening
                    email or LinkedIn, copying a link or getting a visit through
                    it. Clicks alone don’t confirm delivery.
                  </p>
                  <p>
                    Opened · {value(gifts.all.opened)} distinct gift links. Each
                    link counts once when opened outside the sender’s known
                    session. An elf can use multiple channels. The same gift
                    appears under its source and its channel. Untracked
                    invitations and earlier shares are excluded.
                  </p>
                </details>
              </>
            ) : (
              <p role="alert">
                Gift figures are unavailable. <a href={link(days)}>Try again</a>
              </p>
            )}
          </section>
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
                {Object.entries({
                  ...audiences,
                  pending: "Awaiting organisation details",
                }).map(([key, label]) => {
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
