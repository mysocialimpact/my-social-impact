"use client";
import { CustomerError } from "@/components/customer-error";
import { clientRequestId } from "@/lib/client-request-id";
import {
  assessmentPrices,
  consultationDeposit,
} from "@/lib/assessment-pricing";
import type { BundlePriceTerms } from "@/lib/commercial-policy-types";
import { BundlePriceChoice, packagePence } from "./bundle-price-choice";
import { placement } from "@/lib/commercial-placements";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, useSession } from "./session";
import {
  EmbeddedAssessmentCheckout,
  FounderPrice,
  type Session,
} from "./assessment-checkout";
import "./meeting-calendar.css";
const money = (p: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(p / 100);
const names: Record<string, string> = {
  claims: "Social Impact Claims Code",
  excellence: "Social Impact Excellence",
  report: "Impact Design Review",
};
type Options = {
  reports: { id: string; title: string; framework: string }[];
  appointments: {
    id: string;
    review_id: string;
    meeting_at: string;
    meeting_state: string | null;
    state: string;
    invoice_balance_pence: number;
    meet_url: string | null;
    refunded_pence: number;
  }[];
};
type Quote = {
  list: number;
  due: number;
  discount: number;
  credit: number;
  founder?: boolean;
};
const post = (data: object) =>
  api("/api/assessment-checkout", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
export function MeetingCalendar({
  publicSuggested,
  initialReview = "",
  initialPromo = "",
  community = [],
  founding,
  initialSlot = "",
}: {
  publicSuggested?: number;
  initialReview?: string;
  initialPromo?: string;
  founding?: {
    code: string;
    discountPence: number;
    places: number | null;
  } | null;
  community?: { code: string; audience: string; discount: number }[];
  initialSlot?: string;
}) {
  const [visit] = useState(() => clientRequestId());
  const { user, loading } = useSession();
  const founderMode = !!user?.founder;
  const [slots, setSlots] = useState<string[]>([]),
    [zone, setZone] = useState("Europe/London"),
    [day, setDay] = useState(""),
    [slot, setSlot] = useState(initialSlot),
    [page, setPage] = useState(0),
    [refresh, reload] = useState(0);
  const [calendarStatus, setCalendarStatus] = useState(
      "Checking availability…",
    ),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<Options>(),
    [review, setReview] = useState(initialReview),
    [promo, setPromo] = useState(initialPromo),
    [promoOpen, setPromoOpen] = useState(!!initialPromo),
    [quote, setQuote] = useState<Quote>(),
    [session, setSession] = useState<Session>(),
    [pending, setPending] = useState("");
  const [receipt, setReceipt] = useState("");
  const previewDiscount =
    promo.trim() === founding?.code
      ? founding.discountPence
      : community.find((c) => c.code === promo.trim())?.discount;
  const signed = !!user && !user.anonymous;
  useEffect(() => {
    setZone(
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London",
    );
    let on = true;
    api("/api/meetings")
      .then((v) => {
        if (on) {
          setSlots(v.slots);
          setCalendarStatus(
            v.slots.length
              ? ""
              : "No appointments are available in the current booking window.",
          );
        }
      })
      .catch(() => {
        if (on)
          setCalendarStatus(
            "The diary is temporarily unavailable. Please try again.",
          );
      });
    return () => {
      on = false;
    };
  }, [refresh]);
  useEffect(() => {
    if (!signed) return;
    let on = true;
    api("/api/meetings/options")
      .then((v: Options) => {
        if (on) {
          setOptions(v);
          setReview((old) =>
            v.reports.some((r) => r.id === old) ? old : v.reports[0]?.id || "",
          );
        }
      })
      .catch((e) => {
        if (on) setError(e.message);
      });
    return () => {
      on = false;
    };
  }, [signed, receipt]);
  const [access, setAccess] = useState<{
    review: string;
    terms?: BundlePriceTerms;
  }>();
  const [chosen, setChosen] = useState("");
  const terms = access?.review === review ? access.terms : undefined;
  const reservation = options?.appointments.find(
    (a) => a.review_id === review && ["open", "creating"].includes(a.state),
  );
  const legacy = Boolean(
    (signed && review && access?.review === review && !terms) ||
    (!signed && initialPromo),
  );
  const humanPrice = terms
    ? packagePence(chosen, terms.suggested.human, terms.minimum.human, 14900)
    : undefined;
  useEffect(() => {
    let active = true;
    setChosen("");
    setQuote(undefined);
    if (!signed || !review) return;
    void api("/api/assessment-checkout/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ review }),
    })
      .then((data) => {
        if (active)
          setAccess({
            review,
            terms: data.bundle ? data.pricePolicy : undefined,
          });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [signed, review]);
  const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: zone }).format(
      new Date(iso),
    );
  const dateKey = (iso: string) =>
    fmt(iso, { day: "2-digit", month: "short", year: "numeric" });
  const days = [...new Set(slots.map(dateKey))],
    activeDay = days.includes(day)
      ? day
      : (slots.includes(slot) ? dateKey(slot) : days[page * 5]) || "";
  const finish = useCallback(() => {
    if (session) {
      setPending(session.id);
      setSession(undefined);
    }
  }, [session]);
  useEffect(() => {
    if (!pending) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let count = 0;
    async function poll() {
      try {
        const d = await api("/api/assessment-checkout/status", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: pending }),
        });
        if (stopped) return;
        if (d.meetingState === "confirmed" && !d.refunded) {
          setReceipt(
            "Your meeting is confirmed. Look for the Google Calendar invitation in your inbox.",
          );
          window.dispatchEvent(new Event("mid-workspace-refresh"));
          setPending("");
          return;
        }
        if (
          d.refunded ||
          d.meetingState === "refunded" ||
          d.state === "expired"
        ) {
          setReceipt(
            d.state === "expired"
              ? "Your checkout expired. Choose a new time."
              : "A conflict prevented confirmation. Your deposit was refunded.",
          );
          setPending("");
          return;
        }
        if (++count < 20) timer = setTimeout(poll, 2500);
        else {
          setReceipt(
            "We’re checking your deposit. Your booking status will appear here when you return.",
          );
          setPending("");
        }
      } catch {
        if (!stopped) {
          setError(
            "Payment status is temporarily unavailable. Return here to check your booking.",
          );
          setPending("");
        }
      }
    }
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [pending]);
  async function calculate(checkout = false) {
    setBusy(true);
    setError("");
    try {
      const result = await post({
        action: checkout ? "checkout" : "quote",
        tier: "human",
        context: {
          placement: placement(
            new URLSearchParams(location.search).get("from"),
          ),
          entry: placement(
            new URLSearchParams(location.search).get("entry") ||
              new URLSearchParams(location.search).get("from"),
          ),
          visit:
            new URLSearchParams(location.search)
              .get("visit")
              ?.match(/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i)?.[0] ||
            visit,
          device: matchMedia("(max-width:700px)").matches
            ? "mobile"
            : "desktop",
        },
        review,
        ...(slot ? { slot } : {}),
        ...(!terms && promo.trim() ? { promotion: promo.trim() } : {}),
        ...(terms && humanPrice != null
          ? { chosenPence: checkout && quote ? quote.list : humanPrice }
          : {}),
        ...(checkout && quote
          ? {
              due: quote.due,
              ...(quote.founder ? { founderDiscount: quote.discount } : {}),
            }
          : {}),
      });
      if (result.founderConfirmed) {
        window.dispatchEvent(new Event("mid-workspace-refresh"));
        setQuote(undefined);
        setReceipt(
          "Founder booking confirmed for £0.00. Your assessment is available in My Reports.",
        );
        return;
        return;
      }
      if (result.pending && result.quote.tier !== "human") {
        setError("Finish your existing assessment checkout before booking.");
        return;
      }
      if (checkout) {
        if (result.clientSecret) setSession(result);
        else setPending(result.id);
      } else {
        if (result.pending) setPromo(result.pending.promotion || "");
        setQuote(result.quote);
        if (result.pending?.slot) setSlot(result.pending.slot);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please retry.");
      if (checkout) {
        setQuote(undefined);
        reload((x) => x + 1);
      }
    } finally {
      setBusy(false);
    }
  }
  const pick = (s: string) => {
    setSlot(s);
    setQuote(undefined);
    setError("");
  };
  return (
    <section
      className="mid-meeting"
      id="meeting-calendar"
      aria-labelledby="booking-title"
    >
      <div className="meeting-intro">
        <h1 id="booking-title">
          Book your review <span>with Marcus.</span>
        </h1>
        <p>
          Discuss{" "}
          {terms
            ? "all three perspectives on your report"
            : "your completed assessment"}{" "}
          with Marcus on Google Meet for 30 minutes.{" "}
          {founderMode
            ? "Founder bookings are recorded for testing and your assessment is unlocked immediately."
            : "Pay a £50 deposit to book. We invoice the balance afterwards."}
        </p>
        <p>
          {terms ? (
            <>
              <strong>
                {money(terms.suggested.human)} suggested package price
              </strong>
              . Includes Ultimate AI and specialist review. The assigned
              specialist can read the uploaded report to prepare for your
              meeting. We aim to deliver written professional findings to My
              Reports within two days after the booked session.
            </>
          ) : !legacy ? (
            <>
              {publicSuggested ? (
                <strong>
                  {money(publicSuggested)} suggested price for the new
                  three-perspective package.{" "}
                </strong>
              ) : null}
              Select your completed report to check your price and availability.
            </>
          ) : signed && review && access?.review !== review ? (
            "Checking the price for your report…"
          ) : previewDiscount ? (
            <>
              <strong>
                {money(assessmentPrices.human - previewDiscount)} with{" "}
                {promo.trim()}
              </strong>{" "}
              · £50 deposit and{" "}
              {money(
                assessmentPrices.human - consultationDeposit - previewDiscount,
              )}{" "}
              after the meeting, subject to eligibility and any report credits.
            </>
          ) : founding ? (
            <>
              <strong>
                {money(assessmentPrices.human - founding.discountPence)}{" "}
                founding price
              </strong>{" "}
              {founding.places
                ? "for the first " + founding.places + " eligible purchasers"
                : "for eligible purchasers"}{" "}
              with{" "}
              <button
                className="text-link"
                type="button"
                disabled={!!session || !!pending}
                onClick={() => {
                  setPromo(founding.code);
                  setPromoOpen(true);
                  setQuote(undefined);
                  setError("");
                }}
              >
                {founding.code}
              </button>
              . Standard consultation price {money(assessmentPrices.human)}.
            </>
          ) : (
            <>
              <strong>{money(assessmentPrices.human)} total</strong> ·{" "}
              {money(assessmentPrices.human - consultationDeposit)} balance at
              the standard rate before eligible credits.
            </>
          )}
        </p>
        {legacy && community.length > 0 && !session && !pending && (
          <details>
            <summary>Community discounts</summary>
            <ul className="community-codes">
              {community.map((c) => (
                <li key={c.code}>
                  <button
                    type="button"
                    onClick={() => {
                      setPromo(c.code);
                      setPromoOpen(true);
                      setQuote(undefined);
                      setError("");
                    }}
                  >
                    {c.code}
                  </button>{" "}
                  {c.audience} · {money(c.discount)} off
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="meeting-picker">
        {calendarStatus ? (
          <p role="status">
            {calendarStatus.startsWith("Checking") ? calendarStatus : <CustomerError message={calendarStatus}/> }
            {!calendarStatus.startsWith("Checking") && (
              <button
                className="text-link"
                onClick={() => reload((x) => x + 1)}
              >
                Refresh dates
              </button>
            )}
          </p>
        ) : (
          <>
            <div className="meeting-dates">
              <button
                aria-label="Previous dates"
                disabled={!page || !!session}
                onClick={() => {
                  setPage(page - 1);
                  setDay(days[(page - 1) * 5]);
                  pick("");
                }}
              >
                ←
              </button>
              {days.slice(page * 5, page * 5 + 5).map((d) => {
                const v = slots.find((s) => dateKey(s) === d)!;
                return (
                  <button
                    key={d}
                    disabled={!!session}
                    aria-pressed={d === activeDay}
                    onClick={() => {
                      setDay(d);
                      pick("");
                    }}
                  >
                    <small>{fmt(v, { weekday: "short" })}</small>
                    <strong>{fmt(v, { day: "numeric" })}</strong>
                    <small>{fmt(v, { month: "short" })}</small>
                  </button>
                );
              })}
              <button
                aria-label="Next dates"
                disabled={(page + 1) * 5 >= days.length || !!session}
                onClick={() => {
                  setPage(page + 1);
                  setDay(days[(page + 1) * 5]);
                  pick("");
                }}
              >
                →
              </button>
            </div>
            <p>Times in {zone.replaceAll("_", " ")}</p>
            <div className="meeting-times">
              {slots
                .filter((s) => dateKey(s) === activeDay)
                .map((s) => (
                  <button
                    key={s}
                    disabled={!!session}
                    aria-pressed={slot === s}
                    onClick={() => pick(s)}
                  >
                    {fmt(s, { hour: "2-digit", minute: "2-digit" })}
                  </button>
                ))}
            </div>
          </>
        )}
        {legacy && !session && !pending && (
          <details
            className="meeting-promo"
            open={promoOpen}
            onToggle={(e) => setPromoOpen(e.currentTarget.open)}
          >
            <summary>Have a promo code?</summary>
            <label>
              Promo code
              <input
                value={promo}
                maxLength={32}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => {
                  setPromo(e.target.value.toUpperCase());
                  setQuote(undefined);
                  setError("");
                }}
              />
            </label>
            <small>Your code is checked before you pay the £50 deposit.</small>
          </details>
        )}
        {!loading && !signed ? (
          <Link
            className="button primary"
            href={
              "/login?next=" +
              encodeURIComponent(
                "/book?" +
                  new URLSearchParams({
                    ...(initialReview ? { review: initialReview } : {}),
                    from: placement(
                      new URLSearchParams(location.search).get("from"),
                    ),
                    entry: placement(
                      new URLSearchParams(location.search).get("entry") ||
                        new URLSearchParams(location.search).get("from"),
                    ),
                    ...(slot ? { slot } : {}),
                    ...(promo.trim() ? { promo: promo.trim() } : {}),
                  }).toString(),
              )
            }
          >
            Sign in to book
          </Link>
        ) : (
          signed &&
          options &&
          !session &&
          !pending && (
            <>
              {options.reports.length ? (
                <>
                  <label>
                    Report and assessment
                    <select
                      value={review}
                      onChange={(e) => {
                        setReview(e.target.value);
                        setQuote(undefined);
                      }}
                    >
                      {options.reports.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} · {names[r.framework]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {terms && (
                    <>
                      {reservation ? (
                        <p>
                          Your existing reservation can be resumed at its agreed
                          price.
                        </p>
                      ) : terms.available.human || founderMode ? (
                        <BundlePriceChoice
                          value={chosen}
                          disabled={busy}
                          change={(v) => {
                            setChosen(v);
                            setQuote(undefined);
                          }}
                          minimum={terms.minimum.human}
                          maximum={14900}
                          suggested={terms.suggested.human}
                        />
                      ) : (
                        <p>
                          Human review bookings are currently full or paused.{" "}
                          <a href="/contact">Enquire about availability</a>.
                        </p>
                      )}
                    </>
                  )}
                  {slot && (
                    <p>
                      <strong>
                        {fmt(slot, {
                          weekday: "short",
                          day: "numeric",
                          month: "long",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </strong>
                    </p>
                  )}
                  {quote?.founder ? (
                    <FounderPrice
                      name="Human Intelligence"
                      list={quote.list}
                      discount={quote.discount}
                    />
                  ) : (
                    quote && (
                      <p>
                        {quote.discount > 0 && (
                          <>
                            <strong>
                              {promo} · {money(quote.discount)} off
                            </strong>
                            <br />
                          </>
                        )}
                        £50 deposit today · {money(quote.due - 5000)} invoiced
                        after the meeting.
                        {quote.credit > 0
                          ? " Includes " +
                            money(quote.credit) +
                            " in previous payments."
                          : ""}
                      </p>
                    )
                  )}
                  <button
                    className="button primary"
                    disabled={
                      (!slot && !founderMode) ||
                      !review ||
                      busy ||
                      access?.review !== review ||
                      (!!terms &&
                        !reservation &&
                        ((!terms.available.human && !founderMode) ||
                          humanPrice === null))
                    }
                    onClick={() => calculate(!!quote)}
                  >
                    {busy
                      ? "Checking…"
                      : quote
                        ? quote.founder
                          ? "Confirm booking — £0.00"
                          : "Pay £50 deposit"
                        : "Check my price"}
                  </button>
                </>
              ) : (
                <Link href="/review" className="button primary">
                  Complete a free review to book
                </Link>
              )}
            </>
          )
        )}
        {session && (
          <EmbeddedAssessmentCheckout session={session} onComplete={finish} />
        )}
        {pending && (
          <p role="status">Confirming your deposit and diary booking…</p>
        )}
        {receipt && <p role="status">{receipt}</p>}
        {error && <CustomerError message={error} />}
        {!!options?.appointments.length && (
          <div>
            <h3>Your appointments</h3>
            {options.appointments.map((a) => (
              <p key={a.id}>
                {fmt(a.meeting_at, {
                  day: "numeric",
                  month: "long",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                ·{" "}
                {a.refunded_pence || a.meeting_state === "refunded"
                  ? "Refunded"
                  : a.meeting_state === "confirmed"
                    ? "Confirmed"
                    : "Awaiting payment confirmation"}
                {a.meeting_state === "confirmed" &&
                  !a.refunded_pence &&
                  a.meet_url && (
                    <>
                      {" "}
                      · <a href={a.meet_url}>Join Google Meet</a>
                    </>
                  )}
                {a.state !== "paid" && (
                  <button
                    className="text-link"
                    onClick={() => {
                      setReview(a.review_id);
                      setDay(dateKey(a.meeting_at));
                      pick(a.meeting_at);
                    }}
                  >
                    Resume this appointment
                  </button>
                )}
              </p>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
