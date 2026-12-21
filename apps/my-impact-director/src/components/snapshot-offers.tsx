"use client";

import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { perspectives } from "@/lib/review-proposition";
import {
  founding50ReviewTitle,
  humanReviewPricePence,
  snapshotFounding50Eligibility,
  snapshotUltimateAssessments,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import { money } from "@/lib/review-offers";
import { Arrow } from "./icons";
import { ReviewDock } from "./review-upgrade-bar";

const price = money(ultimatePricePence);
const reviewValue = money(humanReviewPricePence);

const benefits = [
  ["More powerful AI intelligence", "A deeper review using more capable AI."],
  [
    "Three comprehensive assessment scores",
    "See your report through three specialist perspectives.",
  ],
  [
    "What’s working well",
    "Understand your strengths and what makes them effective.",
  ],
  [
    "Where you could improve",
    "Spot gaps, weaknesses and missed opportunities.",
  ],
  [
    "Detailed findings and supporting evidence",
    "See what shaped each score, with quotations and page references where available.",
  ],
  [
    "Your practical improvement plan",
    "Prioritise specific changes to your report and how you manage impact.",
  ],
  [
    "Understand the limitations",
    "See where the evidence ends and what would help establish more.",
  ],
] as const;

export type SessionOffer = {
  ready: boolean;
  requested?: boolean;
  booked?: boolean;
};

export function SnapshotOffers({
  review,
  login,
  select,
  busy,
  hideDock,
  remaining,
  checkout,
  onSeen,
  loading,
  founderMode,
  founderInUserMode,
  switchError,
}: {
  review: string;
  login?: string;
  select?: (placement: "insight" | "bottom") => void;
  busy?: boolean;
  hideDock?: boolean;
  remaining?: number | null;
  checkout?: ReactNode;
  onSeen?: () => void;
  loading?: boolean;
  founderMode?: boolean;
  founderInUserMode?: boolean;
  switchError?: string;
}) {
  const openedFromDock = useRef(false);
  const full = remaining === 0;
  useEffect(() => {
    if (!hideDock && select) onSeen?.();
  }, [hideDock, select, onSeen]);
  const loginHref = login?.startsWith("/login?")
    ? "/login?next=" +
      encodeURIComponent("/reviews/" + review + "?results=1#snapshot-upgrades")
    : login;
  const actionLabel = founderInUserMode
    ? "Switch to Founder mode"
    : `Unlock the complete picture — ${founderMode ? "£0" : price}`;

  function goTo(event: MouseEvent<HTMLAnchorElement>, section: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const target = document.getElementById(section);
    if (!target) return;
    event.preventDefault();
    history.replaceState(history.state, "", "#" + section);
    if (section === "snapshot-upgrades") openedFromDock.current = true;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }

  const actionText = (
    <>
      <span>{actionLabel}</span>
      <b>
        <Arrow diagonal />
      </b>
    </>
  );

  return (
    <>
      <section className="se-premium" id="perspectives">
        <div className="se-offer-head">
          <div>
            <span className="se-tag">Ultimate AI · One payment per report</span>
            <h2>
              You’ve only seen <em>part of the picture.</em>
            </h2>
            <p className="se-offer-assessments">
              {snapshotUltimateAssessments}
            </p>
            {!full && (
              <p className="se-offer-review">
                Plus a professional review worth <strong>{reviewValue}</strong>,
                included for our Founding 50.
              </p>
            )}
          </div>
          <div className="se-offer-pricing">
            <div className="se-offer-values">
              <div className="se-offer-total">
                <span>Just</span>
                <strong>{price}</strong>
              </div>
              {!full && (
                <div className="se-offer-included">
                  <strong>{reviewValue}</strong>
                  <span>Professional review included</span>
                </div>
              )}
            </div>
            <p className="se-offer-eligibility">
              {full ? (
                "Founding 50 places have been allocated."
              ) : (
                <>Included at no extra cost. {snapshotFounding50Eligibility}</>
              )}
            </p>
          </div>
        </div>
        <ul className="se-methods" aria-label="Three specialist methodologies">
          {perspectives.map((p) => (
            <li key={p.id}>
              <Image
                src={"/brand/" + p.logo}
                width={148}
                height={148}
                alt={p.name}
              />
              <p>
                {p.id === "excellence"
                  ? "How effectively do you manage your impact?"
                  : p.question}
              </p>
            </li>
          ))}
        </ul>
        <section className="se-benefits" aria-labelledby="ultimate-benefits">
          <h3 id="ultimate-benefits">What you’ll receive.</h3>
          <ul>
            {benefits.map(([title, detail]) => (
              <li key={title}>
                <strong>{title}</strong>
                <p>{detail}</p>
              </li>
            ))}
          </ul>
        </section>
        <div className="se-order">
          {loginHref ? (
            <Link className="se-buy" href={loginHref}>
              {actionText}
            </Link>
          ) : select ? (
            <button
              className="se-buy"
              type="button"
              disabled={busy}
              onClick={() =>
                select(openedFromDock.current ? "bottom" : "insight")
              }
            >
              {actionText}
            </button>
          ) : (
            <span role="status">
              {loading
                ? "Checking availability…"
                : "Checkout is currently unavailable."}
            </span>
          )}
          {switchError && <CustomerError message={switchError} />}
        </div>
      </section>
      {checkout}
      <section className="se-human" id="founding-session" tabIndex={-1}>
        <Image
          src="/brand/marcus-warry.jpg"
          width={460}
          height={575}
          alt="Marcus Warry ACA"
        />
        <div>
          <span className="se-tag">Founding 50</span>
          <h2>{founding50ReviewTitle}</h2>
          <p className="se-human-value">
            <strong>{reviewValue}</strong>
            <span>
              {full
                ? "Value of the 30-minute Founding 50 review."
                : "A 30-minute professional review included at no extra cost."}
            </span>
          </p>
          <p>
            Spend 30 minutes with <strong>Marcus Warry ACA</strong>, co-founder
            of My Social Impact. Talk through your findings and agree what to
            improve.
          </p>
          <p>
            Available to the first <strong>50 eligible organisations</strong> to
            buy Ultimate AI for <strong>{price}</strong>. Book once all three
            assessments are ready.
          </p>
          {remaining != null && (
            <p className="se-availability">
              {full
                ? "All Founding 50 places allocated."
                : `${remaining} of 50 places remaining`}
            </p>
          )}
        </div>
      </section>
      <section className="se-impact" aria-labelledby="founding-impact">
        <Image
          src="/impact/un-sdg-17.jpg"
          width={160}
          height={160}
          alt="United Nations Sustainable Development Goal 17 — Partnerships for the Goals"
        />
        <div>
          <h2 id="founding-impact">
            Better intelligence. <em>Greater impact. Together.</em>
          </h2>
          <p>
            By joining our Founding 50, you help us improve our methods, build
            meaningful benchmarks and make specialist impact intelligence more
            accessible.
          </p>
          <Link href="/impact#partnerships">Explore Our Impact →</Link>
        </div>
      </section>
      {!hideDock && (select || loginHref) && (
        <ReviewDock label="Your next steps">
          <div className="se-dock">
            <a
              className="se-buy"
              href="#snapshot-upgrades"
              onClick={(event) => goTo(event, "snapshot-upgrades")}
            >
              <span>
                <strong>
                  {founderInUserMode
                    ? "Switch to Founder mode"
                    : `Ultimate AI · Just ${price}`}
                </strong>
                <small>
                  {founderInUserMode && `Ultimate AI · ${price}. `}
                  {snapshotUltimateAssessments}
                </small>
                {founderMode && <small>£0 in Founder mode</small>}
              </span>
              <b>
                <Arrow diagonal />
              </b>
            </a>
            <a
              className="se-meet"
              href="#founding-session"
              onClick={(event) => goTo(event, "founding-session")}
            >
              <Image
                src="/brand/marcus-warry.jpg"
                width={58}
                height={58}
                alt=""
              />
              <span>
                <strong>
                  {full
                    ? "Founding 50 places allocated"
                    : `${reviewValue} professional review included`}
                </strong>
                {!full && (
                  <small>
                    Paid Founding 50 · First 50 eligible £29 upgrades.
                  </small>
                )}
              </span>
              <b>
                <Arrow diagonal />
              </b>
            </a>
          </div>
        </ReviewDock>
      )}
    </>
  );
}
