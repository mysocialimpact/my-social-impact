"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import {
  assessmentTierNames,
  assessmentUpgradeModels,
  assessmentQuote,
  consultationDeposit,
  assessmentTiers,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { ReportCommerce } from "./report-commercial";
import { placement, type Placement } from "@/lib/commercial-placements";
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
  children,
}: {
  review: string;
  live: boolean;
  selling: boolean;
  children: (panel: React.ReactNode) => React.ReactNode;
}) {
  const [reports, setReports] = useState<PurchasedReport[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [level, setLevel] = useState("");
  const [access, setAccess] = useState<{
    credit: number;
    booking: boolean;
    founding: { code: string; discount: number } | null;
  }>({ credit: 0, booking: false, founding: null });
  const [selected, setSelected] = useState(false);
  const attribution = useRef<Placement>("direct");
  const [visit] = useState(() => crypto.randomUUID());
  const device = () =>
    matchMedia("(max-width:700px)").matches ? "mobile" : "desktop";
  const entry = () =>
    placement(new URLSearchParams(location.search).get("from"));
  function signal(
    stage: "view" | "offer" | "select",
    at: Placement,
    target?: AssessmentTier,
  ) {
    if (live && level && level !== "internal")
      void fetch(endpoint + "/engagement", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stage,
          review,
          visit,
          placement: at,
          entry: entry(),
          device: device(),
          target,
        }),
        keepalive: true,
      }).catch(() => {});
  }
  const [readError, setReadError] = useState("");
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const data = await post("/status", { review });
        if (!active) return;
        setReports(data.reports);
        setLevel(data.level);
        setAccess({
          credit: data.credit ?? 0,
          booking: !!data.booking,
          founding: data.founding ?? null,
        });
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
  const recorded = useRef(new Set<string>());
  const track = useCallback(
    (stage: "view" | "offer", at = entry()) => {
      if (level === "internal") return;
      const key = stage + ":" + at;
      if (recorded.current.has(key)) return;
      recorded.current.add(key);
      signal(stage, at);
      if (stage === "offer" && live && selling && level === "everyday")
        void recordEngagement({ stage: "seen", review });
    },
    [live, selling, level, review, visit],
  );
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
        context: {
          placement: attribution.current,
          entry: entry(),
          visit,
          device: device(),
        },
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
        if (live && result.pending?.slot && result.quote.tier === "human") {
          const params = new URLSearchParams({
            review,
            slot: result.pending.slot,
            visit,
            from: attribution.current,
            entry: entry(),
          });
          if (result.pending.promotion)
            params.set("promo", result.pending.promotion);
          location.assign("/book?" + params);
          return;
        }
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

  function select(choice: AssessmentTier, at: Placement) {
    if (busy || session || completion) {
      document.getElementById("commercial-checkout")?.scrollIntoView();
      return;
    }
    if (level === "internal") {
      setSelected(true);
      setTier(choice);
      setQuote(
        assessmentQuote(
          choice,
          0,
          choice === "human" ? (access.founding?.discount ?? 0) : 0,
        ),
      );
      requestAnimationFrame(() =>
        document.getElementById("commercial-checkout")?.focus(),
      );
      return;
    }
    track("offer", at);
    signal("select", at, choice);
    attribution.current = at;
    if (choice === "human") {
      const params = new URLSearchParams({
        review,
        from: at,
        entry: entry(),
        visit,
      });
      if (access.founding) params.set("promo", access.founding.code);
      location.assign("/book?" + params);
      return;
    }
    setSelected(true);
    setTier(choice);
    setQuote(null);
    void request("quote", choice);
    requestAnimationFrame(() =>
      document.getElementById("commercial-checkout")?.focus(),
    );
  }
  const panel = (
    <section
      id="commercial-checkout"
      tabIndex={-1}
      hidden={!selected && !reports.length && !readError && live}
      className="review-followup-checkout"
      aria-labelledby="assessment-checkout-title"
    >
      <h2 id="assessment-checkout-title">
        {reports.length ? "Your paid assessment" : "Your assessment upgrade"}
      </h2>
      {live ? (
        <p>
          One payment for this report and framework. Payments go to The Ideas
          Shed Limited for MSI.
        </p>
      ) : (
        <p>Stripe Sandbox. Use a test card.</p>
      )}
      {live && level === "internal" && (
        <p>
          Customer price preview. Your Founder account is exempt from payment.
        </p>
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
          {quote.tier !== "human" && (
            <p>
              {assessmentUpgradeModels[quote.tier].replace("openai/", "")} will
              revisit this framework and return five findings with sources,
              uncertainties and suggested changes. The original score stays the
              same.
            </p>
          )}
          <dl>
            <dt>Standard price</dt>
            <dd>{money(quote.list)}</dd>
            <dt>Promotion</dt>
            <dd>−{money(quote.discount)}</dd>
            <dt>Previous payments credited</dt>
            <dd>−{money(quote.credit)}</dd>
            <dt>
              {level === "internal" ? "Customer payment today" : "Due today"}
            </dt>
            <dd>
              <strong>
                {money(
                  level === "internal" && quote.tier === "human"
                    ? consultationDeposit
                    : quote.due,
                )}
              </strong>
            </dd>
          </dl>
          <p>
            Total across this assessment’s eligible payments{" "}
            {money(quote.packageTotal)}.
          </p>
          {level === "internal" && quote.tier === "human" && (
            <p>
              {money(quote.due - consultationDeposit)} invoiced after the
              consultation.
            </p>
          )}
          {!session && level !== "internal" && (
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
    </section>
  );
  return (
    <ReportCommerce.Provider
      value={{
        level: level === "internal" ? "everyday" : level,
        founderPreview: level === "internal",
        ...access,
        selling: selling && live,
        busy: busy || completion,
        track,
        select,
      }}
    >
      {children(panel)}
    </ReportCommerce.Provider>
  );
}
