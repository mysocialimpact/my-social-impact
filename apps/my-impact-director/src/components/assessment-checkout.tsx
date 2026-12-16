"use client";
import { clientRequestId } from "@/lib/client-request-id";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import {
  assessmentTierNames,
  assessmentTiers,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import type { PurchasedReport } from "@/lib/paid-assessments";
import { PaidAssessmentReports } from "./paid-assessment-reports";
import { BundlePriceChoice, packagePence } from "./bundle-price-choice";
import type { BundlePriceTerms } from "@/lib/commercial-policy-types";
import { money as displayMoney } from "@/lib/review-offers";
import "./bundle-checkout.css";
import { bundleProposition } from "@/lib/review-proposition";
import { ReviewDock, ReviewUpgradeBar } from "./review-upgrade-bar";
import { ReportCommerce } from "./report-commercial";
import { placement, type Placement } from "@/lib/commercial-placements";
import { api } from "./session";
import {
  assessmentProgressActive,
  assessmentProgressLabel,
  paidAssessmentAnchor,
} from "@/lib/paid-assessment-progress";

type Quote = {
  tier: AssessmentTier;
  list: number;
  credit: number;
  discount: number;
  packageTotal: number;
  due: number;
  founder?: boolean;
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
export function FounderPrice({
  name,
  list,
  discount,
}: {
  name: string;
  list: number;
  discount: number;
}) {
  return (
    <dl>
      <dt>{name}</dt>
      <dd>{money(list)}</dd>
      <dt>Founder discount (100%)</dt>
      <dd>−{money(discount)}</dd>
      <dt>Total payable</dt>
      <dd>
        <strong>{money(0)}</strong>
      </dd>
    </dl>
  );
}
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
  freeReader = false,
  customerPreview = false,
}: {
  freeReader?: boolean;
  customerPreview?: boolean;
  review: string;
  live: boolean;
  selling: boolean;
  children: (panel: React.ReactNode) => React.ReactNode;
}) {
  const [reports, setReports] = useState<PurchasedReport[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [level, setLevel] = useState("");
  const [founder, setFounder] = useState(false);
  const [customerLevel, setCustomerLevel] = useState("");
  const founderMode = founder && !customerPreview;
  const [access, setAccess] = useState<{
    credit: number;
    ownedTiers?: AssessmentTier[];
    bundle?: boolean;
    pricePolicy?: BundlePriceTerms;
    booking: boolean;
    founding: { code: string; discount: number } | null;
  }>({ credit: 0, booking: false, founding: null });
  const [offerViewed, setOfferViewed] = useState(false);
  const [selected, setSelected] = useState(false);
  const attribution = useRef<Placement>("direct");
  const [visit] = useState(() => clientRequestId());
  const device = () =>
    matchMedia("(max-width:700px)").matches ? "mobile" : "desktop";
  const entry = () =>
    placement(new URLSearchParams(location.search).get("from"));
  function signal(
    stage: "view" | "offer" | "select",
    at: Placement,
    target?: AssessmentTier,
  ) {
    if (live && level && !founder)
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
  const [confirmed, setConfirmed] = useState(false);
  const lastGeneration = useRef("");
  function refreshGeneration() {
    setRefresh((n) => n + 1);
    window.dispatchEvent(new Event("mid-workspace-refresh"));
  }
  async function retry(report: PurchasedReport) {
    try {
      await post("/status", {
        action: "retry",
        order: report.orderId,
        framework: report.framework,
      });
    } finally {
      refreshGeneration();
    }
  }
  useEffect(() => {
    let active = true;
    let waitingForReports = false;
    let loading = false;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      if (loading) return;
      loading = true;
      clearTimeout(timer);
      try {
        const data = await post("/status", { review });
        if (!active) return;
        setReports(customerPreview ? [] : data.reports);
        setConfirmed(false);
        const generation = JSON.stringify(
          data.reports.map((report: PurchasedReport) => [
            report.orderId,
            report.framework,
            report.generation,
            report.completedSections,
          ]),
        );
        if (lastGeneration.current !== generation) {
          lastGeneration.current = generation;
          window.dispatchEvent(new Event("mid-workspace-refresh"));
        }
        setLevel(customerPreview ? "everyday" : data.level);
        setFounder(!!data.founder);
        setCustomerLevel(customerPreview ? "" : data.customerLevel);
        setAccess({
          credit: data.credit ?? 0,
          ownedTiers: customerPreview ? [] : data.ownedTiers,
          bundle: data.bundle,
          pricePolicy: data.pricePolicy,
          booking: !!data.booking,
          founding: data.founding ?? null,
        });
        setReadError("");
        if (data.level === "advanced" && !data.founder) setTier("ultimate");
        waitingForReports = data.reports.some((report: PurchasedReport) =>
          report.generation
            ? assessmentProgressActive(report.generation)
            : report.status === "preparing",
        );
        if (waitingForReports) timer = setTimeout(load, 15000);
      } catch (e) {
        if (active) {
          if (waitingForReports) timer = setTimeout(load, 15000);
          setReadError(
            e instanceof Error
              ? e.message
              : "Could not load your paid reports.",
          );
        }
      } finally {
        loading = false;
      }
    }
    window.addEventListener("focus", load);
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("focus", load);
    };
  }, [review, refresh, customerPreview]);
  const recorded = useRef(new Set<string>());
  const track = useCallback(
    (stage: "view" | "offer", at = entry()) => {
      if (founder) return;
      const key = stage + ":" + at;
      if (recorded.current.has(key)) return;
      recorded.current.add(key);
      signal(stage, at);
      if (stage === "offer" && at !== "bottom") setOfferViewed(true);
      if (stage === "offer" && live && selling && level === "everyday")
        void recordEngagement({ stage: "seen", review });
    },
    [live, selling, level, founder, review, visit],
  );
  const [tier, setTier] = useState<AssessmentTier>("advanced");
  const [priceText, setPriceText] = useState("");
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
          setNotice(
            data.creditOnly
              ? "Your earlier payment covered this upgrade."
              : "Stripe confirmed your payment.",
          );
          setConfirmed(true);
          refreshGeneration();
          setSelected(false);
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

  async function request(
    action: "quote" | "checkout",
    choice = tier,
    amount?: number,
  ) {
    if (customerPreview) {
      if (action === "quote" && access.pricePolicy) {
        const list = amount ?? access.pricePolicy.suggested[choice];
        setQuote({
          tier: choice,
          list,
          credit: 0,
          discount: 0,
          packageTotal: list,
          due: list,
        });
      }
      return;
    }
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
        ...(access.bundle &&
        (amount !== undefined || (action === "checkout" && quote))
          ? { chosenPence: amount ?? quote?.list }
          : {}),
        ...(choice === "human" && promotion.trim()
          ? { promotion: promotion.trim() }
          : {}),
        ...(action === "checkout" && quote
          ? {
              due: quote.due,
              ...(quote.founder ? { founderDiscount: quote.discount } : {}),
            }
          : {}),
      });
      if (result.founderConfirmed) {
        setQuote(null);
        setSelected(false);
        setNotice("Upgrade confirmed for £0.00.");
        setConfirmed(true);
        refreshGeneration();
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
    if (busy || session || completion || access.ownedTiers?.includes(choice)) {
      document.getElementById("commercial-checkout")?.scrollIntoView();
      return;
    }
    setPriceText("");
    setOfferViewed(true);
    track("offer", at);
    signal("select", at, choice);
    attribution.current = at;
    if (choice === "human" && !customerPreview) {
      const params = new URLSearchParams({
        review,
        from: at,
        entry: entry(),
        visit,
      });
      if (access.founding && !founderMode)
        params.set("promo", access.founding.code);
      location.assign("/book?" + params);
      return;
    }
    setSelected(true);
    setTier(choice);
    setQuote(null);
    void request("quote", choice);
    requestAnimationFrame(() =>
      document
        .getElementById(
          access.bundle ? "bundle-order-details" : "commercial-checkout",
        )
        ?.focus(),
    );
  }
  const terms = access.pricePolicy;
  const price = terms
    ? packagePence(
        priceText,
        terms.suggested[tier],
        terms.minimum[tier],
        tier === "human" ? 14900 : undefined,
      )
    : undefined;
  const offerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = offerRef.current;
    if (!target || !terms || !level || founder) return;
    track("view");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        track("offer", "insight");
        observer.disconnect();
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [level, terms, track]);
  const ownedBundle = Boolean(
    access.bundle && assessmentTiers.some((t) => t === level),
  );
  const held = reports.some((r) => r.status === "needs_help");
  const ownedTiers = [
    ...new Set([
      ...(access.ownedTiers ?? []),
      ...reports.map((r) => r.sourceTier ?? r.tier),
    ]),
  ];
  const active = !held
    ? reports.find(
        (report) =>
          report.generation && assessmentProgressActive(report.generation),
      )
    : undefined;
  const interrupted = reports.find(
    (report) => report.generation === "interrupted",
  );
  const dockReport = interrupted ?? active;
  const dockLink =
    dockReport?.orderId && dockReport.framework
      ? "#" + paidAssessmentAnchor(dockReport.orderId, dockReport.framework)
      : "#private-paid-reports";
  const panel = (
    <section
      id="commercial-checkout"
      tabIndex={-1}
      hidden={
        !access.bundle &&
        !selected &&
        !reports.length &&
        !readError &&
        !notice &&
        live
      }
      className="review-followup-checkout"
      aria-labelledby="assessment-checkout-title"
    >
      <h2 id="assessment-checkout-title">
        {ownedBundle
          ? "Your assessments"
          : access.bundle
            ? "Choose your intelligence"
            : reports.length
              ? "Your assessments"
              : "Your assessment upgrade"}
      </h2>
      <PaidAssessmentReports
        reports={reports}
        reviewId={review}
        human={customerLevel === "human"}
        onRetry={retry}
      />
      {!held &&
        access.bundle &&
        terms &&
        level &&
        (level !== "human" || founderMode) && (
          <div ref={offerRef} className="bundle-selector">
            {ownedBundle && <h3>Explore a further review</h3>}
            {ownedBundle && access.credit > 0 && (
              <p>
                Eligible previous payments of {displayMoney(access.credit)}{" "}
                count towards a further review. Your exact balance appears
                before checkout.
              </p>
            )}
            {ownedBundle ? (
              <p>Each level covers all three perspectives on this report.</p>
            ) : (
              <>
                <h3>{bundleProposition}</h3>
                <p>
                  Every level includes a more detailed assessment of your free
                  perspective, plus the other two. Choose the depth of analysis
                  and support that suits your team.
                </p>
              </>
            )}
            <div className="bundle-menu">
              {assessmentTiers.map((t, i) => {
                const owned =
                  ["everyday", "advanced", "ultimate", "human"].indexOf(
                    level,
                  ) >=
                  i + 1;
                if (ownedTiers.includes(t) || (!founderMode && owned))
                  return null;
                const bookable =
                  founderMode ||
                  (terms.available[t] && (t !== "human" || access.booking));
                return (
                  <article
                    key={t}
                    className={t === "ultimate" ? "recommended" : ""}
                  >
                    <div className="bundle-title">
                      <h3>{assessmentTierNames[t]}</h3>
                      <strong className="bundle-price">
                        {displayMoney(terms.suggested[t])}
                      </strong>
                    </div>
                    <p className="bundle-benefit">
                      {
                        [
                          "Get findings linked to your report and practical edits across all three perspectives.",
                          "Recommended. Examine conflicting evidence and alternative explanations, with priorities and examples for your report.",
                          "Build on Ultimate AI with a 30-minute specialist consultation and written findings.",
                        ][i]
                      }
                    </p>
                    <div className="bundle-actions">
                      {!bookable && t === "human" ? (
                        <a
                          className="button secondary"
                          href="/contact"
                          aria-label="Enquire about Human Intelligence"
                        >
                          Enquire
                        </a>
                      ) : (selling || founderMode) && bookable ? (
                        <button
                          type="button"
                          className="button secondary"
                          disabled={busy || completion || !!session}
                          onClick={() => select(t, "insight")}
                        >
                          {t === "human"
                            ? "Choose a time"
                            : "Choose " + assessmentTierNames[t]}
                        </button>
                      ) : (
                        <a className="button secondary" href="/contact">
                          Enquire
                        </a>
                      )}
                      <details>
                        <summary
                          aria-label={assessmentTierNames[t] + " details"}
                        >
                          Details
                        </summary>
                        <p>
                          {t === "advanced"
                            ? "Find source-linked explanations, strengths and practical changes across claims, reporting and design."
                            : t === "ultimate"
                              ? "Our recommended AI review examines conflicting evidence and alternative explanations. It adds examples and priorities across all three perspectives."
                              : "Includes Ultimate AI and a 30-minute consultation. Your assigned specialist can read the uploaded report. We aim to add written findings to My Reports within two days after your session. A £50 deposit secures a booking."}
                        </p>
                        {t !== "human" && (
                          <p>
                            AI findings are based on your report and cannot
                            independently verify impact.
                          </p>
                        )}
                      </details>
                    </div>
                  </article>
                );
              })}
            </div>
            <p>
              Paid reviews help fund free snapshots for other organisations.
            </p>
          </div>
        )}
      {founderMode ? (
        <p>Founder mode applies a 100% discount at checkout.</p>
      ) : live ? (
        <p>
          {!access.bundle && "One payment for this report and framework. "}
          Payments go to The Ideas Shed Limited for MSI.
        </p>
      ) : (
        <p>Stripe Sandbox. Use a test card.</p>
      )}
      {live && !selling && !founderMode && level === "everyday" && (
        <p>New paid upgrades are currently unavailable for this account.</p>
      )}
      {access.bundle && selected && (
        <h3 tabIndex={-1} id="bundle-order-details">
          Review your {assessmentTierNames[tier]} upgrade
        </h3>
      )}
      {access.bundle &&
        terms &&
        selected &&
        tier !== "human" &&
        !orderId &&
        !session && (
          <>
            <BundlePriceChoice
              suggested={terms.suggested[tier]}
              minimum={terms.minimum[tier]}
              disabled={busy}
              value={priceText}
              change={(v) => {
                setPriceText(v);
                setQuote(null);
              }}
            />
            {!quote && (
              <button
                className="button secondary"
                disabled={busy || price == null}
                onClick={() => void request("quote", tier, price ?? undefined)}
              >
                Check my price
              </button>
            )}
          </>
        )}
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
      ) : selling && level && !live && !access.bundle && !founderMode ? (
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
          {!quote.founder && <h3>{assessmentTierNames[quote.tier]}</h3>}
          {!access.bundle && quote.tier !== "human" && (
            <p>
              Your selected review will revisit this framework and return five
              findings with sources, uncertainties and suggested changes. The
              original score stays the same.
            </p>
          )}
          {quote.founder ? (
            <FounderPrice
              name={assessmentTierNames[quote.tier]}
              list={quote.list}
              discount={quote.discount}
            />
          ) : (
            <dl>
              {(quote.discount > 0 || quote.credit > 0) && (
                <>
                  <dt>
                    {access.bundle ? "Chosen package price" : "Standard price"}
                  </dt>
                  <dd>{money(quote.list)}</dd>
                </>
              )}
              {!access.bundle && quote.discount > 0 && (
                <>
                  <dt>Promotion</dt>
                  <dd>−{money(quote.discount)}</dd>
                </>
              )}
              {quote.credit > 0 && (
                <>
                  <dt>Previous payments credited</dt>
                  <dd>−{money(quote.credit)}</dd>
                </>
              )}
              <dt>Due today</dt>
              <dd>
                <strong>{money(quote.due)}</strong>
              </dd>
            </dl>
          )}
          {quote.credit > 0 && (
            <p>
              Total across this assessment’s eligible payments{" "}
              {money(quote.packageTotal)}.
            </p>
          )}
          {!session && (
            <button
              className="button primary"
              type="button"
              disabled={customerPreview || busy || completion}
              onClick={() => void request("checkout")}
            >
              {busy
                ? "Opening checkout…"
                : quote.founder
                  ? "Confirm upgrade — £0.00"
                  : quote.due === 0
                    ? "Use my credit to upgrade"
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
        level,
        generationPending: confirmed || !!active,
        askUpgradeBarrier:
          selling &&
          !founderMode &&
          offerViewed &&
          level === "everyday" &&
          !selected &&
          !orderId &&
          !busy &&
          !completion,
        founderPreview: founderMode,
        ...access,
        ownedTiers,
        selling: !held && ((selling && live) || founderMode),
        busy: busy || completion,
        track,
        select,
      }}
    >
      {children(panel)}
      {(confirmed || dockReport) && !session && !completion && (
        <ReviewDock label="Assessment generation">
          <div role="status">
            <strong>
              {(confirmed || active) && (
                <span
                  aria-hidden="true"
                  className="processing-ring workspace-progress-ring"
                />
              )}
              {dockReport?.generation
                ? assessmentProgressLabel(dockReport.generation)
                : "Preparing review"}
            </strong>
            <span>
              {dockReport?.processing?.message ||
                "You can return to your assessment in My Reports."}
            </span>
          </div>
          <a href={dockLink}>
            {active || confirmed ? "View progress" : "Resume or retry"}
          </a>
        </ReviewDock>
      )}
      {freeReader &&
        !confirmed &&
        !reports.length &&
        terms &&
        (selling || founderMode) &&
        level === "everyday" &&
        !session &&
        !completion && (
          <ReviewUpgradeBar
            terms={terms}
            booking={access.booking}
            founder={founderMode}
            onSelect={(t) => select(t, "bottom")}
            onSeen={() => track("offer", "bottom")}
          />
        )}
    </ReportCommerce.Provider>
  );
}
