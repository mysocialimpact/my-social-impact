"use client";

import { useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import {
  assessmentTierNames,
  assessmentPrices,
  assessmentTiers,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { api } from "./session";

type Quote = {
  tier: AssessmentTier;
  list: number;
  credit: number;
  discount: number;
  packageTotal: number;
  due: number;
};
export type Session = {
  id: string;
  clientSecret: string | null;
  publishableKey: string;
  state: string;
};
const moneyFormat = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});
const money = (pence: number) => moneyFormat.format(pence / 100);
const endpoint = "/api/assessment-checkout";
function post(path: string, payload: object) {
  return api(endpoint + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
}

function recordEngagement(
  event:
    | { stage: "seen"; review: string }
    | { stage: "opened"; review: string; order: string },
) {
  return fetch(endpoint + "/engagement", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(event),
    keepalive: true,
  }).catch(() => undefined);
}

export function EmbeddedAssessmentCheckout({
  session,
  onComplete,
  review,
}: {
  session: Session;
  onComplete: () => void;
  review?: string;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Opening secure checkout…");
  useEffect(() => {
    const clientSecret = session.clientSecret;
    if (!clientSecret) return;
    let active = true;
    let checkout: StripeEmbeddedCheckout | undefined;
    void (async () => {
      try {
        const { loadStripe } = await import("@stripe/stripe-js");
        const stripe = await loadStripe(session.publishableKey);
        if (!active || !mount.current) return;
        if (!stripe) throw new Error("Stripe is unavailable");
        checkout = await stripe.initEmbeddedCheckout({
          clientSecret,
          onComplete,
        });
        if (!active || !mount.current) {
          checkout.destroy();
          return;
        }
        checkout.mount(mount.current);
        if (review)
          void recordEngagement({ stage: "opened", review, order: session.id });
        setStatus("");
      } catch {
        if (active)
          setStatus(
            "Stripe could not open. Close checkout and try opening it again.",
          );
      }
    })();
    return () => {
      active = false;
      checkout?.destroy();
    };
  }, [session, onComplete, review]);
  return (
    <>
      {status && <p role="status">{status}</p>}
      <div ref={mount} />
    </>
  );
}

export function AssessmentCheckout({
  review,
  live,
  selling,
}: {
  review: string;
  live: boolean;
  selling: boolean;
}) {
  const [reports, setReports] = useState<PurchasedReport[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [level, setLevel] = useState("");
  const [readError, setReadError] = useState("");
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const data = await post("/status", { review });
        if (!active) return;
        setReports(data.reports);
        if (data.reports.length) {
          const disclosure = document.getElementById("intelligence");
          if (disclosure instanceof HTMLDetailsElement) disclosure.open = true;
        }
        setLevel(data.level);
        setReadError("");
        if (data.level === "advanced") setTier("ultimate");
        if (
          data.reports.some(
            (report: PurchasedReport) => report.status === "preparing",
          )
        )
          timer = setTimeout(load, 15000);
      } catch (e) {
        if (active)
          setReadError(
            e instanceof Error
              ? e.message
              : "Could not load your paid reports.",
          );
      }
    }
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [review, refresh]);
  useEffect(() => {
    const offer = document.getElementById("review-upgrade-invitation");
    if (!offer || !live || !selling || level !== "everyday") return;
    let visible = false;
    let sent = false;
    function track() {
      if (visible && !sent && document.visibilityState === "visible") {
        sent = true;
        void recordEngagement({ stage: "seen", review });
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        track();
      },
      { threshold: 0.5 },
    );
    observer.observe(offer);
    document.addEventListener("visibilitychange", track);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", track);
    };
  }, [review, live, selling, level]);
  const [tier, setTier] = useState<AssessmentTier>("advanced");
  const [promotion, setPromotion] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [orderId, setOrderId] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [completion, setCompletion] = useState(false);
  useEffect(() => {
    if (!completion || !orderId) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll(attempt: number) {
      try {
        const data = await post("/status", { id: orderId });
        if (!active) return;
        if (data.state === "paid") {
          setNotice("Stripe confirmed your payment.");
          setRefresh((n) => n + 1);
          setSession(null);
          setQuote(null);
          setOrderId("");
          setCompletion(false);
        } else if (data.state === "expired") {
          setNotice(
            "This checkout expired. Request a fresh price to try again.",
          );
          setSession(null);
          setQuote(null);
          setOrderId("");
          setCompletion(false);
        } else if (attempt < 4) {
          setNotice("Waiting for Stripe to confirm the payment…");
          timer = setTimeout(() => void poll(attempt + 1), 2000);
        } else {
          setNotice(
            "Stripe has not confirmed payment yet. Check again in a moment.",
          );
          setCompletion(false);
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : "Payment status is temporarily unavailable.",
          );
          setCompletion(false);
        }
      }
    }
    void poll(0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [completion, orderId]);

  const requestCompletion = useRef(() => setCompletion(true)).current;

  async function request(action: "quote" | "checkout", choice = tier) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await post("", {
        action,
        review,
        tier: choice,
        ...(choice === "human" && promotion.trim()
          ? { promotion: promotion.trim() }
          : {}),
        ...(action === "checkout" && quote ? { due: quote.due } : {}),
      });
      if (result.internal) {
        setQuote(null);
        setNotice("Founder access is exempt from payment.");
      } else if (action === "quote") {
        setQuote(result.quote);
        if (result.pending) {
          setTier(result.quote.tier);
          setPromotion(result.pending.promotion ?? "");
          setOrderId(result.pending.id);
          setNotice("An existing checkout is ready to resume.");
        }
      } else {
        setOrderId(result.id);
        if (result.clientSecret) setSession(result);
        else {
          setNotice("Checking the saved payment status…");
          setCompletion(true);
        }
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not open this assessment checkout.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="review-followup-checkout"
      aria-labelledby="assessment-checkout-title"
    >
      <h2 id="assessment-checkout-title">Advanced and Ultimate AI reports</h2>
      {live ? (
        <p>
          One payment for this report and framework. Payments go to The Ideas
          Shed Limited for MSI.
        </p>
      ) : (
        <p>Stripe Sandbox. Use a test card.</p>
      )}
      {live && level === "internal" && (
        <p>Founder access is exempt from payment.</p>
      )}
      {live && !selling && level === "everyday" && (
        <p>New paid upgrades are currently unavailable for this account.</p>
      )}
      {reports.map((report) => (
        <article key={report.tier}>
          <h3>{assessmentTierNames[report.tier]}</h3>
          {report.result ? (
            <>
              <p>
                {report.model
                  ? `Model used for this follow-up: ${report.model}.`
                  : "The model used for this follow-up was not recorded."}
              </p>
              <p>{report.result.summary}</p>
              {report.result.sections.map((section) => (
                <section key={section.principle}>
                  <h4>{section.principle}</h4>
                  <p>{section.finding}</p>
                  <p>{section.uncertainty}</p>
                  <p>
                    <strong>Recommended change</strong> {section.action}
                  </p>
                  <details>
                    <summary>Source evidence</summary>
                    {section.evidence.map((e) => (
                      <blockquote key={e.page + e.quote}>
                        {e.quote}{" "}
                        <a href={`/reviews/${review}/source?page=${e.page}`}>
                          Page {e.page}
                        </a>
                      </blockquote>
                    ))}
                  </details>
                </section>
              ))}
            </>
          ) : report.status === "needs_help" ? (
            <p>
              Your payment is saved.{" "}
              <a href="/feedback">
                Contact us about completing your assessment.
              </a>
            </p>
          ) : (
            <p role="status">
              Preparing your assessment. You can return to this report in My
              Reports.
            </p>
          )}
        </article>
      ))}
      {readError && (
        <p role="alert">
          {readError}{" "}
          <button onClick={() => setRefresh((n) => n + 1)}>Try again</button>
        </p>
      )}
      <div role="status">{notice}</div>
      {error && <p role="alert">{error}</p>}
      {session ? (
        <>
          <EmbeddedAssessmentCheckout
            session={session}
            onComplete={requestCompletion}
            review={live ? review : undefined}
          />
          <button
            className="button secondary small"
            type="button"
            onClick={() => setSession(null)}
          >
            Close payment form
          </button>
        </>
      ) : selling &&
        level &&
        live &&
        (level === "everyday" || level === "advanced") ? (
        <div
          className="toolbar"
          role="group"
          aria-label="Choose a paid follow-up"
        >
          {(["advanced", "ultimate"] as const)
            .filter((choice) => choice !== level)
            .map((choice) => (
              <button
                className={
                  choice === "advanced" ? "button primary" : "button secondary"
                }
                type="button"
                key={choice}
                disabled={busy || completion}
                onClick={() => {
                  setTier(choice);
                  setQuote(null);
                  void request("quote", choice);
                }}
              >
                See my price for {assessmentTierNames[choice]} ·{" "}
                {money(assessmentPrices[choice])} list
              </button>
            ))}
        </div>
      ) : selling && level && !live ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void request("quote");
          }}
        >
          <label>
            Assessment level
            <select
              disabled={busy}
              value={tier}
              onChange={(event) => {
                setTier(event.target.value as AssessmentTier);
                setQuote(null);
              }}
            >
              {assessmentTiers.map((choice) => (
                <option value={choice} key={choice}>
                  {assessmentTierNames[choice]}
                </option>
              ))}
            </select>
          </label>
          {tier === "human" && (
            <label>
              Promotion code
              <input
                disabled={busy}
                value={promotion}
                maxLength={32}
                onChange={(event) => {
                  setPromotion(event.target.value);
                  setQuote(null);
                }}
              />
            </label>
          )}
          <button className="button secondary" disabled={busy}>
            {busy ? "Checking price…" : "Calculate my price"}
          </button>
        </form>
      ) : null}
      {quote && (
        <div className="notice">
          <h3>{assessmentTierNames[quote.tier]}</h3>
          <dl>
            <dt>Standard price</dt>
            <dd>{money(quote.list)}</dd>
            <dt>Promotion</dt>
            <dd>−{money(quote.discount)}</dd>
            <dt>Previous payments credited</dt>
            <dd>−{money(quote.credit)}</dd>
            <dt>Due today</dt>
            <dd>
              <strong>{money(quote.due)}</strong>
            </dd>
          </dl>
          <p>
            Total across this assessment’s eligible payments{" "}
            {money(quote.packageTotal)}.
          </p>
          {!session && (
            <button
              className="button primary"
              type="button"
              disabled={busy || completion}
              onClick={() => void request("checkout")}
            >
              {busy
                ? "Opening checkout…"
                : `Review the ${money(quote.due)} ${live ? "payment" : "test payment"}`}
            </button>
          )}
        </div>
      )}
      {orderId && (
        <button
          className="button secondary small"
          type="button"
          disabled={completion}
          onClick={() => setCompletion(true)}
        >
          Check payment status
        </button>
      )}
      <p>
        <a href={"/book?review=" + encodeURIComponent(review)}>
          Book a Human Intelligence consultation →
        </a>
      </p>
    </section>
  );
}
