"use client";

import { useState, useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { perspectives } from "@/lib/review-proposition";
import examples from "@/lib/public-review-examples.json";
import {
  founding50Path,
  marcusReviewEmail,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import { money } from "@/lib/review-offers";
import { FoundingRequest } from "./founding-request";
import { Arrow } from "./icons";
import { ReviewDock } from "./review-upgrade-bar";

const price = money(ultimatePricePence);
const takeaways = {
  excellence:
    "See where each of the five pillars comes through and what your next draft could show more clearly.",
  claims:
    "Trace specific claims back to the evidence. Find where wording goes too far and how to qualify it.",
  report:
    "See how layout, storytelling and charts work on selected pages, with practical ways to improve readability.",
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
          <span className="se-tag">Real example · Earlier review</span>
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
}) {
  const [sent, setSent] = useState(false);
  const [open, setOpen] = useState(false);
  const human = useRef<HTMLElement>(null);
  const requested = sent || session?.requested;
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
  function book() {
    if (session?.ready) setOpen(true);
    requestAnimationFrame(() => {
      const target =
        human.current?.querySelector<HTMLElement>(".se-book") ?? human.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "start" });
    });
  }
  function action(dock: boolean) {
    const text = (
      <>
        <span>
          {dock ? <small>Ultimate AI</small> : null}Unlock all three assessments
          · {price}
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
          onClick={() => select(dock ? "bottom" : "insight")}
        >
          {text}
        </button>
      );
    return dock ? null : (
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
        <Methods />
        <div className="se-order">
          <p>
            {login
              ? "Sign in for free to save your snapshot. You choose whether to pay for Ultimate AI."
              : "Your free snapshot stays saved. Add three detailed assessments with evidence and practical recommendations."}
          </p>
          {action(false)}
        </div>
      </section>
      {checkout}
      <section
        className="se-human"
        ref={human}
        id="founding-session"
        tabIndex={-1}
      >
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
          <p>
            Talk through your findings with Marcus, co-founder of My Social
            Impact. Bring a draft to prioritise edits or a published report to
            plan what evidence to collect next.
          </p>
          <p>
            <strong>
              One free session for each of the first 50 eligible organisations.
            </strong>{" "}
            No paid upgrade required.
          </p>
          {requested ? (
            <p role="status">
              <strong>Request received.</strong> Marcus will confirm a time by
              email.
            </p>
          ) : session?.ready ? (
            <>
              <button
                className="se-book"
                aria-expanded={open}
                onClick={() => (open ? setOpen(false) : book())}
              >
                {open ? "Close booking form −" : "Request a time with Marcus →"}
              </button>
              {open && (
                <FoundingRequest review={review} onSent={() => setSent(true)} />
              )}
            </>
          ) : session ? (
            <p>
              Your existing Ultimate booking opens when its three assessments
              are ready. Eligible Free Snapshot bookings open as soon as the
              Snapshot is complete.
            </p>
          ) : login ? (
            <Link className="se-book" href={loginFor("founding-session")}>
              Sign in free to check eligibility →
            </Link>
          ) : loading ? (
            <p>Checking your eligibility…</p>
          ) : (
            <>
              <p>
                {full
                  ? "All places have been allocated."
                  : preview
                    ? "Preview only. Founder and test reviews don’t claim a place."
                    : "We can’t confirm a place for this report."}
              </p>
              {!full && (
                <a
                  className="se-book"
                  href={
                    "mailto:" +
                    marcusReviewEmail +
                    "?subject=Founding%2050%20eligibility"
                  }
                >
                  Ask Marcus about eligibility →
                </a>
              )}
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
            {action(true)}
            {!requested && !full && (
              <button className="se-meet" onClick={book}>
                <Image
                  src="/brand/marcus-warry.jpg"
                  width={58}
                  height={58}
                  alt=""
                />
                <span>
                  <small>First 50 eligible organisations</small>Free 30-minute
                  human review
                </span>
                <b>
                  <Arrow diagonal />
                </b>
              </button>
            )}
          </div>
        </ReviewDock>
      )}
    </>
  );
}
