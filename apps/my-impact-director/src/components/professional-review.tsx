import { CustomerError } from "@/components/customer-error";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ongoingSupportPath,
  bespokeSolutionsPath,
} from "@/lib/service-journeys";
import { consultationDeposit } from "@/lib/assessment-pricing";
import {
  humanReviewPricePence,
  marcusReviewEmail,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import { money } from "@/lib/review-offers";
import {
  EmbeddedAssessmentCheckout,
  type Session,
} from "./assessment-checkout";
import { FoundingBooking, type Calendar } from "./founding-booking";
import type { SessionOffer } from "./snapshot-offers";
import { ReviewDock } from "./review-upgrade-bar";
import { api } from "./session";

export type Appointment = {
  slot: string;
  state: "confirmed" | "open" | "creating";
  meet?: string;
  id: string;
};

function post(path: string, body: object) {
  return api("/api/assessment-checkout" + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function Deposit({
  review,
  slot,
  credit,
  preview,
  confirmed,
  lock,
}: {
  lock: (locked: boolean) => void;
  review: string;
  slot: string;
  credit: number;
  preview: boolean;
  confirmed: () => void;
}) {
  const [session, setSession] = useState<Session>();
  const [pending, setPending] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const due = humanReviewPricePence - credit;
  const finish = useCallback(() => {
    if (session) {
      setPending(session.id);
      setSession(undefined);
    }
  }, [session]);
  useEffect(() => {
    if (!pending) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function check(attempt: number) {
      try {
        const status = await post("/status", { id: pending });
        if (!active) return;
        if (
          status.refunded ||
          status.meetingState === "refunded" ||
          status.state === "expired"
        ) {
          setError(
            "This appointment couldn’t be confirmed. Refresh the page to check your booking and choose a new time.",
          );
          setPending("");
        } else if (status.meetingState === "confirmed") {
          confirmed();
        } else if (attempt < 20)
          timer = setTimeout(() => void check(attempt + 1), 2500);
        else
          setError(
            "Confirmation is taking longer than usual. Refresh to check your appointment before trying again.",
          );
      } catch {
        if (active)
          setError(
            "Refresh to check your payment and appointment before trying again.",
          );
      }
    }
    void check(0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pending, confirmed]);
  async function checkout() {
    if (preview || busy) return;
    lock(true);
    setBusy(true);
    setError("");
    const input = {
      tier: "human",
      slot,
      review,
      chosenPence: humanReviewPricePence,
    };
    try {
      const { quote, pending: held } = await post("", {
        ...input,
        action: "quote",
      });
      if (
        quote.tier !== "human" ||
        quote.list !== humanReviewPricePence ||
        quote.due !== due ||
        quote.credit !== credit ||
        (held && held.slot !== slot)
      )
        throw new Error(
          "Your price or reserved time has changed. Refresh to check the details before paying.",
        );
      const result = await post("", { ...input, action: "checkout", due });
      if (result.clientSecret) setSession(result);
      else setPending(result.id);
    } catch (e) {
      lock(false);
      setError(
        e instanceof Error
          ? e.message
          : "Please check your selected time and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="founding-details">
      <strong>
        {new Date(slot).toLocaleString("en-GB", {
          dateStyle: "long",
          timeStyle: "short",
        })}{" "}
        · 30 minutes
      </strong>
      <p>
        {money(humanReviewPricePence)} professional review less {money(credit)}{" "}
        in previous payments. Total {money(due)}. Pay{" "}
        {money(consultationDeposit)} now through Stripe. The Ideas Shed Limited
        will invoice the remaining {money(due - consultationDeposit)} after the
        meeting.
      </p>
      {session ? (
        <>
          <EmbeddedAssessmentCheckout session={session} onComplete={finish} />
          <button
            className="button secondary"
            type="button"
            onClick={() => {
              setSession(undefined);
              lock(false);
            }}
          >
            Close payment form
          </button>
        </>
      ) : pending ? (
        <p role="status">Checking payment and appointment…</p>
      ) : (
        <button
          type="button"
          className="ur-button"
          disabled={busy || preview}
          onClick={checkout}
        >
          {busy ? "Checking your booking…" : "Pay £50 deposit"}
        </button>
      )}
      {error && <CustomerError message={error} />}
    </div>
  );
}

export function ProfessionalReview({
  review,
  founding,
  processing,
  appointment,
  preview,
  available,
  credit,
  refresh,
}: {
  review: string;
  founding: SessionOffer | null;
  processing: boolean;
  appointment?: Appointment;
  preview: boolean;
  available: boolean;
  credit: number;
  refresh: () => void;
}) {
  const [sample, setSample] = useState<"included" | "paid">("included");
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<Calendar["state"]>();
  const included = preview ? sample === "included" : !!founding;
  const booked =
    state === "confirmed" ||
    (!preview &&
      (appointment?.state === "confirmed" || (founding?.booked && !state)));
  const requested = state === "requested" || (!preview && founding?.requested);
  const cancelled = state === "cancelled";
  const paused =
    !preview &&
    !booked &&
    !requested &&
    !appointment &&
    !included &&
    (!available ||
      credit < 100 ||
      credit > humanReviewPricePence - consultationDeposit);
  const pending =
    !preview && !!founding && !founding.ready && !booked && !requested;
  const complimentary =
    !preview && !!founding?.ready && !booked && !requested && !cancelled;
  const label = booked
    ? "View your appointment"
    : requested
      ? "View your request"
      : cancelled
        ? "View booking update"
        : paused
          ? "Enquire about availability"
          : included
            ? preview
              ? "Preview free consultation"
              : "Book your free consultation"
            : appointment
              ? "Resume your booking"
              : "Book your professional review";
  const applied =
    included || paused ? 0 : preview ? ultimatePricePence : credit;
  const price = (
    <span className="ur-price">
      {(included || applied > 0) && <s>{money(humanReviewPricePence)}</s>}{" "}
      <strong>{money(included ? 0 : humanReviewPricePence - applied)}</strong>
    </span>
  );
  const panel = useRef<HTMLDivElement>(null);
  const confirmed = useCallback(() => {
    setState("confirmed");
    refresh();
  }, [refresh]);
  function show() {
    setOpen(true);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    });
  }
  const action = pending ? (
    <a className="ur-button" href="#private-paid-reports">
      Check assessment progress ↑
    </a>
  ) : paused ? (
    <a
      className="ur-button"
      href={
        "mailto:" +
        marcusReviewEmail +
        "?subject=Professional%20review%20availability"
      }
    >
      {label} ↗
    </a>
  ) : (
    <button
      type="button"
      className="ur-button"
      aria-expanded={open}
      aria-controls="ur-calendar"
      onClick={show}
    >
      {label} →
    </button>
  );
  return (
    <>
      <section className="ur ur-human" id="founding-session" tabIndex={-1}>
        {preview && (
          <div className="ur-preview">
            <strong>Founder preview</strong>
            <button
              aria-pressed={included}
              onClick={() => {
                setSample("included");
                setOpen(false);
              }}
            >
              Founding 50 · £0
            </button>
            <button
              aria-pressed={!included}
              onClick={() => {
                setSample("paid");
                setOpen(false);
              }}
            >
              Paid · with credit
            </button>
            <span>Sample times only. Booking and payment are disabled.</span>
          </div>
        )}
        <div className="ur-portrait">
          <Image
            src="/brand/marcus-warry.jpg"
            width={460}
            height={575}
            alt="Marcus Warry ACA"
          />
          <div>
            <h2>
              AI intelligence meets <em>human expertise.</em>
            </h2>
            <p>
              Spend 30 minutes with <strong>Marcus Warry ACA</strong>. Talk
              through your results, ask questions about your scores and agree
              which improvements to tackle first. Leave with practical next
              steps for your team.
            </p>
            {booked || requested || cancelled ? (
              <strong role="status">
                {booked
                  ? "Your professional review is booked."
                  : requested
                    ? "We’ve received your review request."
                    : "Your appointment was cancelled."}
              </strong>
            ) : (
              <>
                <div className="ur-value">Professional review {price}</div>
                {applied > 0 && (
                  <p>
                    Includes {money(applied)} credit for your report. Pay{" "}
                    {money(consultationDeposit)} when booking and the balance
                    after your consultation.
                  </p>
                )}
                {included && (
                  <p>
                    {preview
                      ? "Sample offer for eligible participants."
                      : pending
                        ? "Your place is reserved. Booking opens when all three reports are ready."
                        : "Included with your Ultimate AI purchase."}
                  </p>
                )}
              </>
            )}
            {paused && (
              <p>
                Paid bookings are currently paused. Contact Marcus to discuss
                availability.
              </p>
            )}
            {action}
            <div className="ur-next">
              <a href={ongoingSupportPath}>Get ongoing impact support →</a>
              <a href={bespokeSolutionsPath}>
                Implement your plan with The Ideas Shed →
              </a>
            </div>
          </div>
        </div>
        <div id="ur-calendar" ref={panel} tabIndex={-1} hidden={!open}>
          {open && preview && (
            <strong className="ur-preview">
              Founder preview · Sample times only. Booking and payment are
              disabled.
            </strong>
          )}
          {open &&
            (requested ? (
              <p>Check your email for the booking details.</p>
            ) : booked && !included ? (
              <p role="status">
                {appointment?.slot &&
                  new Date(appointment.slot).toLocaleString("en-GB", {
                    dateStyle: "long",
                    timeStyle: "short",
                  })}{" "}
                · Check your calendar invitation for details.{" "}
                {appointment?.meet && (
                  <a href={appointment.meet}>Join Google Meet →</a>
                )}
              </p>
            ) : (
              <FoundingBooking
                key={sample}
                preview={preview}
                review={review}
                reservation={appointment?.slot}
                onStatus={setState}
                paid={
                  included
                    ? undefined
                    : (slot, lock) => (
                        <Deposit
                          lock={lock}
                          key={slot}
                          review={review}
                          slot={slot}
                          preview={preview}
                          credit={preview ? ultimatePricePence : credit}
                          confirmed={confirmed}
                        />
                      )
                }
              />
            ))}
        </div>
      </section>
      <ReviewDock label="Professional review">
        <div className="ur-dock">
          {complimentary || pending ? (
            <>
              <div>
                <strong>
                  Your complimentary 30-minute consultation is included!
                </strong>
                <small>
                  {pending
                    ? "Booking opens when all three assessments are ready."
                    : "Discuss your findings with Marcus and agree practical priorities."}
                </small>
              </div>
              {action}
            </>
          ) : processing &&
            !appointment &&
            !booked &&
            !requested &&
            !preview ? (
            <>
              <div>
                <strong>Your order is saved</strong>
                <small>Return through My Progress at any time.</small>
              </div>
              <a className="ur-button" href="#private-paid-reports">
                View assessments ↑
              </a>
            </>
          ) : (
            <>
              <Image
                src="/brand/marcus-warry.jpg"
                alt=""
                width={52}
                height={52}
              />
              <div>
                <strong>
                  {booked
                    ? "Review booked"
                    : requested
                      ? "Review requested"
                      : cancelled
                        ? "Booking update"
                        : "Professional review"}
                </strong>
                <small>
                  {preview ? "Founder preview · " : ""}30 minutes with Marcus
                  Warry ACA
                </small>
              </div>
              {!booked && !requested && !cancelled && price}
              {action}
            </>
          )}
        </div>
      </ReviewDock>
    </>
  );
}
