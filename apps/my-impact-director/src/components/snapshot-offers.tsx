"use client";

import { useState, useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { perspectives } from "@/lib/review-proposition";
import examples from "@/lib/public-review-examples.json";
import {
  founding50Path,
  humanReviewPricePence,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import { money } from "@/lib/review-offers";
import { FoundingBooking } from "./founding-booking";
import { Arrow } from "./icons";
import { ReviewDock } from "./review-upgrade-bar";

const price = money(ultimatePricePence);
const takeaways = {
  excellence:
    "See detailed findings for all five pillars, how each scored and which evidence and edits matter most.",
  claims:
    "See which claims your evidence supports, where the wording goes further and how to qualify it.",
  report:
    "Find ways to strengthen storytelling, layout, readability and charts, with specific edits on selected pages.",
};

function Methods() {
  const [index, setIndex] = useState(0);
  const current = perspectives[index];
  const sample = examples.examples[current.id];
  return (
    <>
      <div
        className="se-methods"
        role="group"
        aria-label="Choose a sample assessment"
      >
        {perspectives.map((p, i) => (
          <button
            type="button"
            key={p.id}
            aria-controls="se-example"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            <Image
              src={"/brand/" + p.logo}
              width={148}
              height={148}
              alt={p.name}
            />
            <span>{p.question}</span>
            <small>{i === index ? "Example open ↓" : "See example ↓"}</small>
          </button>
        ))}
      </div>
      <div id="se-example" aria-live="polite">
        <div key={current.id}>
          <h3>{current.name}</h3>
          <p>{takeaways[current.id]}</p>
          <Link href={current.href}>{current.link} →</Link>
        </div>
        <div key={current.id + "example"} className="se-sample">
          <span className="se-tag">Example from a completed assessment</span>
          <a
            href={examples.source + "#page=" + sample.advancedPage}
            target="_blank"
            rel="noreferrer"
          >
            charity: water · FY2024 · p. {sample.advancedPage} →
          </a>
          <p>
            <strong>{sample.principle}.</strong> {sample.advanced}
          </p>
          <details>
            <summary>Compare with the shorter finding</summary>
            <p>{sample.free}</p>
          </details>
          <details>
            <summary>See the suggested improvement</summary>
            <p>{sample.action}</p>
          </details>
        </div>
      </div>
    </>
  );
}

export type SessionOffer = { ready: boolean; requested?: boolean };
export function SnapshotOffers({
  review,
  login,
  select,
  busy,
  hideDock,
  session,
  remaining,
  checkout,
  onSeen,
  preview,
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
  session?: SessionOffer | null;
  remaining?: number | null;
  checkout?: ReactNode;
  onSeen?: () => void;
  preview?: boolean;
  loading?: boolean;
  founderMode?: boolean;
  founderInUserMode?: boolean;
  switchError?: string;
}) {
  const [open, setOpen] = useState(false);
  const openedFromDock = useRef(false);
  const requested = session?.requested;
  const full = remaining === 0 && !session;
  useEffect(() => {
    if (!hideDock && select) onSeen?.();
  }, [hideDock, select, onSeen]);
  function loginFor(section: string) {
    if (!login?.startsWith("/login?")) return login!;
    return (
      "/login?next=" +
      encodeURIComponent("/reviews/" + review + "?results=1#" + section)
    );
  }
  function goTo(event: React.MouseEvent<HTMLAnchorElement>, section: string) {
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
  function action() {
    const text = (
      <>
        <span>
          {founderInUserMode
            ? "Switch to Founder mode"
            : founderMode
              ? "Unlock all three assessments — £0"
              : `Unlock all three assessments — ${price}`}
        </span>
        <b>
          <Arrow diagonal />
        </b>
      </>
    );
    if (login)
      return (
        <Link className="se-buy" href={loginFor("snapshot-upgrades")}>
          {text}
        </Link>
      );
    if (select)
      return (
        <button
          className="se-buy"
          type="button"
          disabled={busy}
          onClick={() => select(openedFromDock.current ? "bottom" : "insight")}
        >
          {text}
        </button>
      );
    return (
      <span role="status">
        {loading
          ? "Checking availability…"
          : "Checkout is currently unavailable."}
      </span>
    );
  }
  return (
    <>
      <section className="se-premium" id="perspectives">
        <div className="se-offer-head">
          <div>
            <span className="se-tag">Ultimate AI · One payment per report</span>
            <h2>
              You’ve only seen <em>part of the picture.</em>
            </h2>
          </div>
          <strong>{price}</strong>
          <p>
            Three specialist methodologies. Three scores. One complete review.
          </p>
        </div>
        <ul className="se-deliverables" aria-label="What Ultimate AI includes">
          <li>
            <strong>Three scores</strong> with explanations of what shaped each
            assessment.
          </li>
          <li>
            <strong>Criterion-level findings</strong> with evidence and PDF page
            references where available.
          </li>
          <li>
            <strong>Practical improvements</strong> with specific
            recommendations for your next draft.
          </li>
        </ul>
        <Methods />
        <div className="se-order">
          <p>
            {login
              ? "Sign in for free to save your snapshot. You choose whether to pay for Ultimate AI."
              : "Your free snapshot stays saved. Add three detailed assessments with evidence and practical recommendations."}
          </p>
          {action()}
          {switchError && <p role="alert">{switchError}</p>}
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
          <span className="se-tag">
            Founding 50 · 30 minutes with Marcus Warry ACA
          </span>
          <h2>
            Your first AI review.
            <br />
            Your first human review.
            <br />
            <em>Both free.</em>
          </h2>
          <p className="se-offer-price" aria-label="Normally £150, now £0">
            <del>{money(humanReviewPricePence)}</del>
            <span aria-hidden="true">→</span>
            <strong>£0</strong>
          </p>
          <p>
            Talk through your findings with Marcus, co-founder of My Social
            Impact. Bring a draft to prioritise edits or a published report to
            plan what evidence to collect next.
          </p>
          <p>
            <strong>
              One free session for each of the first 50 eligible organisations.
            </strong>{" "}
            Book from your free Snapshot or your completed Ultimate AI review.
          </p>
          {requested ? (
            <p role="status">
              You’ve already requested this session. Check your email for the
              booking details.
            </p>
          ) : login ? (
            <Link className="se-book" href={loginFor("founding-session")}>
              Sign in free to book your review →
            </Link>
          ) : preview ? (
            <p>
              Calendar booking is available from a verified customer account.
            </p>
          ) : full ? (
            <p>All Founding 50 places have been allocated.</p>
          ) : (
            <>
              <button
                className="se-book"
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {open ? "Close calendar" : "Book your free 30-minute review →"}
              </button>
              {open && <FoundingBooking review={review} />}
            </>
          )}
          <div className="se-availability">
            <Link href={founding50Path}>Eligibility and booking details →</Link>
            {remaining != null && !full && !requested && remaining > 0 && (
              <span>{remaining} of 50 places remaining</span>
            )}
          </div>
        </div>
      </section>
      {!hideDock && (select || login || (!requested && !full)) && (
        <ReviewDock label="Your next steps">
          <div className="se-dock">
            <a
              className="se-buy"
              href="#snapshot-upgrades"
              onClick={(event) => goTo(event, "snapshot-upgrades")}
            >
              <span>
                <small>Ultimate AI · Complete report review</small>
                {founderInUserMode
                  ? "Switch to Founder mode"
                  : founderMode
                    ? "Unlock all three assessments — £0"
                    : `Unlock all three assessments — ${price}`}
              </span>
              <b>
                <Arrow diagonal />
              </b>
            </a>
            {!requested && !full && (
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
                  <small>Founding 50 · Normally £150</small>Free 30-minute human
                  review
                </span>
                <b>
                  <Arrow diagonal />
                </b>
              </a>
            )}
          </div>
        </ReviewDock>
      )}
    </>
  );
}
