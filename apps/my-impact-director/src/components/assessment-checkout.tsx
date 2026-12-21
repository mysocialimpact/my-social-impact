"use client";
import { CustomerError } from "@/components/customer-error";
import { SnapshotOffers, type SessionOffer } from "./snapshot-offers";
import {
  ultimateBundle,
  UltimateResults,
  type Benchmark,
} from "./ultimate-results";
import { ProfessionalReview, type Appointment } from "./professional-review";
import { HumanReviewDelivery } from "./human-review-operations";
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
import {
  founding50Offer,
  founding50Path,
  ultimatePricePence,
} from "@/lib/founding-50-copy";
import type { BundlePriceTerms } from "@/lib/commercial-policy-types";
import { money as displayMoney } from "@/lib/review-offers";
import "./bundle-checkout.css";
import { ReviewDock, ReviewUpgradeBar } from "./review-upgrade-bar";
import { ReportCommerce } from "./report-commercial";
import { placement, type Placement } from "@/lib/commercial-placements";
import { api, useSession } from "./session";
import {
  assessmentProgressActive,
  assessmentProgressLabel,
  stopReasons,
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
      {status &&
        (status === "Opening secure checkout…" ? (
          <p role="status">{status}</p>
        ) : (
          <CustomerError unexpected message={status} />
        ))}
      <div ref={mount} />
    </>
  );
}

export function AssessmentCheckout({
  review,
  live,
  selling,
  children,
  organisation,
  title,
  freeReader = false,
  edition = false,
  customerPreview = false,
  foundingRemaining = null,
}: {
  organisation: string;
  title: string;
  introduction?: string;
  freeReader?: boolean;
  edition?: boolean;
  customerPreview?: boolean;
  foundingRemaining?: number | null;
  review: string;
  live: boolean;
  selling: boolean;
  children: (panel: React.ReactNode) => React.ReactNode;
}) {
  const [reports, setReports] = useState<PurchasedReport[]>([]);
  const [foundingSession, setFoundingSession] = useState<SessionOffer | null>(
    null,
  );
  const [remaining, setRemaining] = useState<number | null>(foundingRemaining);
  const [refresh, setRefresh] = useState(0);
  const [level, setLevel] = useState("");
  const [founder, setFounder] = useState(false);
  const [customerLevel, setCustomerLevel] = useState("");
  const founderMode = founder && !customerPreview;
  const { user } = useSession();
  const founderInUserMode = user?.founderInUserMode === true;
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState("");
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
    if (live && level && !founder && !founderInUserMode)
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
  const [benchmark, setBenchmark] = useState<Benchmark>();
  const [appointment, setAppointment] = useState<Appointment>();
  const refreshBooking = useCallback(() => setRefresh((n) => n + 1), []);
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
        setBenchmark(data.benchmark);
        setAppointment(data.appointment);
        setReports(customerPreview ? [] : data.reports);
        setRemaining(data.foundingRemaining ?? null);
        setFoundingSession(
          customerPreview ? null : (data.foundingSession ?? null),
        );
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
      if (founder || founderInUserMode) return;
      const key = stage + ":" + at;
      if (recorded.current.has(key)) return;
      recorded.current.add(key);
      signal(stage, at);
      if (stage === "offer" && at !== "bottom") setOfferViewed(true);
      if (stage === "offer" && live && selling && level === "everyday")
        void recordEngagement({ stage: "seen", review });
    },
    [live, selling, level, founder, founderInUserMode, review, visit],
  );
  const [tier, setTier] = useState<AssessmentTier>("ultimate");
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
      const payload = {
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
      };
      let result = await post("", payload);
      const directCheckout =
        action === "quote" &&
        edition &&
        live &&
        access.bundle &&
        !founderMode &&
        !founderInUserMode &&
        choice === "ultimate" &&
        result.quote?.due === ultimatePricePence &&
        result.quote?.list === ultimatePricePence &&
        !result.quote.founder;
      if (directCheckout) {
        // The purchase action already states the full price. Open Stripe
        // directly once the server confirms it, leaving payment to Stripe.
        result = await post("", {
          ...payload,
          action: "checkout",
          chosenPence: ultimatePricePence,
          due: ultimatePricePence,
        });
      }
      if (result.founderConfirmed) {
        setQuote(null);
        setSelected(false);
        setNotice("Upgrade confirmed for £0.00.");
        setConfirmed(true);
        refreshGeneration();
      } else if (action === "quote" && !directCheckout) {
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

  async function openFounderWorkspace() {
    if (switching) return;
    setSwitching(true);
    setSwitchError("");
    try {
      await api("/api/account/workspace-mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "founder" }),
      });
      const url = new URL(location.href);
      url.searchParams.delete("audience");
      url.searchParams.set("results", "1");
      url.hash = "snapshot-upgrades";
      history.replaceState(history.state, "", url);
      location.reload();
    } catch (reason) {
      setSwitching(false);
      setSwitchError(
        reason instanceof Error
          ? reason.message
          : "Could not switch workspace.",
      );
    }
  }

  function select(choice: AssessmentTier, at: Placement) {
    if (founderInUserMode && choice === "ultimate") {
      void openFounderWorkspace();
      return;
    }
    if (busy || session || completion || access.ownedTiers?.includes(choice)) {
      document.getElementById("commercial-checkout")?.scrollIntoView();
      return;
    }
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
    requestAnimationFrame(() => {
      const heading = document.getElementById(
        access.bundle ? "bundle-order-details" : "commercial-checkout",
      );
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    });
  }
  const terms = access.pricePolicy;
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
  const upgradeFocus = useRef(false);
  useEffect(() => {
    if (
      level &&
      !upgradeFocus.current &&
      (new URLSearchParams(location.search).get("upgrade") === "ultimate" ||
        (edition &&
          [
            "#snapshot-upgrades",
            "#founding-session",
            "#original-free-snapshot",
          ].includes(location.hash)))
    ) {
      upgradeFocus.current = true;
      const panel = document.getElementById(
        edition
          ? ["#founding-session", "#original-free-snapshot"].includes(
              location.hash,
            )
            ? location.hash.slice(1)
            : "snapshot-upgrades"
          : "commercial-checkout",
      );
      panel?.focus({ preventScroll: true });
      panel?.scrollIntoView({ block: "start" });
    }
  }, [level, edition]);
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
  const active = reports.find(
    (report) =>
      report.generation && assessmentProgressActive(report.generation),
  );
  const interrupted = reports.find(
    (report) => report.generation === "interrupted",
  );
  const dockReport = interrupted ?? active;
  const dockLink =
    dockReport?.orderId && dockReport.framework
      ? "#" + paidAssessmentAnchor(dockReport.orderId, dockReport.framework)
      : "#private-paid-reports";
  const showcase = edition && !ownedBundle && !reports.length && !confirmed;
  const bundleReports =
    access.bundle && !selected && !session && !completion
      ? ultimateBundle(reports)
      : [];
  const archive = reports.filter(
    (r) => !bundleReports.some((current) => current === r),
  );
  const panel = bundleReports.length ? (
    <section id="commercial-checkout" tabIndex={-1}>
      <UltimateResults
        reports={bundleReports}
        review={review}
        organisation={organisation}
        title={title}
        onRetry={retry}
        benchmark={benchmark}
      />
      {readError && (
        <p>
          <CustomerError message={readError} />{" "}
          <button onClick={refreshBooking}>Try again</button>
        </p>
      )}
      {customerLevel === "human" && <HumanReviewDelivery reviewId={review} />}
      <ProfessionalReview
        processing={bundleReports.some((r) => r.status !== "ready")}
        review={review}
        preview={founderMode || founderInUserMode}
        founding={foundingSession}
        appointment={appointment}
        credit={access.credit}
        available={
          !!(selling && access.booking && terms?.professionalReviewAvailable)
        }
        refresh={refreshBooking}
      />
      {archive.length > 0 && (
        <details
          className="reading-context"
          open={
            location.hash === "#assessment-comparison" ||
            archive.some(
              (r) =>
                r.orderId &&
                r.framework &&
                location.hash ===
                  "#" + paidAssessmentAnchor(r.orderId, r.framework),
            )
          }
        >
          <summary>Previous assessments</summary>
          <PaidAssessmentReports
            reports={archive}
            reviewId={review}
            human={false}
            onRetry={retry}
            archived
            comparison={reports}
          />
        </details>
      )}
    </section>
  ) : (
    <section
      id="commercial-checkout"
      tabIndex={-1}
      hidden={
        (!access.bundle || showcase) &&
        !selected &&
        !reports.length &&
        !readError &&
        !error &&
        !notice &&
        (live || showcase)
      }
      className="review-followup-checkout"
      aria-labelledby="assessment-checkout-title"
    >
      <h2 id="assessment-checkout-title" hidden={showcase}>
        {ownedBundle
          ? "Your assessments"
          : access.bundle
            ? showcase
              ? "Ultimate AI checkout"
              : "Choose your intelligence"
            : reports.length
              ? "Your assessments"
              : "Your assessment upgrade"}
      </h2>
      {founderMode &&
        reports.some(
          (report) => report.founder && report.tier === "ultimate",
        ) && (
          <FounderPrice
            name="Ultimate AI"
            list={ultimatePricePence}
            discount={ultimatePricePence}
          />
        )}
      <PaidAssessmentReports
        reports={reports}
        reviewId={review}
        human={customerLevel === "human"}
        onRetry={retry}
      />
      {!showcase &&
        !held &&
        !!level &&
        access.bundle &&
        !ownedTiers.includes("ultimate") &&
        !["ultimate", "human"].includes(level) && (
          <div ref={offerRef} className="bundle-selector">
            <h3>Ultimate AI · £29 per report</h3>
            <p>
              Read all three perspectives, with detailed findings, supporting
              evidence and practical edits.
            </p>
            <p>
              {founding50Offer} <a href={founding50Path}>See the offer →</a>
            </p>
            {founderMode ||
            founderInUserMode ||
            (selling && (terms?.available.ultimate ?? true)) ? (
              <button
                type="button"
                className="button secondary"
                disabled={busy || switching || completion || !!session}
                onClick={() => select("ultimate", "insight")}
              >
                {founderInUserMode
                  ? "Switch to Founder mode"
                  : "Choose Ultimate AI"}
              </button>
            ) : (
              <CustomerError message="Checkout is currently unavailable. You can return to your saved report and try again later." />
            )}
            {access.credit > 0 && (
              <p>Your eligible earlier payment is credited in checkout.</p>
            )}
          </div>
        )}
      {switchError && !showcase && <CustomerError message={switchError} />}
      {founderMode ? (
        <p>Founder mode applies a 100% discount at checkout.</p>
      ) : live && !founderInUserMode ? (
        <p>
          {!access.bundle && "One payment for this report and framework. "}
          Payments go to The Ideas Shed Limited for MSI.
        </p>
      ) : !live && !founderInUserMode ? (
        <p>Stripe Sandbox. Use a test card.</p>
      ) : null}
      {live && !selling && !founderMode && level === "everyday" && (
        <CustomerError
          unexpected={false}
          message="New paid upgrades are currently unavailable for this account. Email Marcus if you’d like help with access."
        />
      )}
      {access.bundle && selected && (
        <h3 tabIndex={-1} id="bundle-order-details">
          Review your {assessmentTierNames[tier]} upgrade
        </h3>
      )}
      {readError && (
        <p>
          <CustomerError message={readError} />{" "}
          <button onClick={() => setRefresh((n) => n + 1)}>Try again</button>
        </p>
      )}
      {notice.startsWith("This checkout expired") ||
      notice.startsWith("Stripe has not confirmed") ? (
        <CustomerError unexpected={false} message={notice} />
      ) : (
        <div role="status">{notice}</div>
      )}
      {error && <CustomerError message={error} />}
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
      ) : null}
      {quote && (
        <div className="notice">
          {!quote.founder && !showcase && (
            <h3>{assessmentTierNames[quote.tier]}</h3>
          )}
          {showcase && (
            <p>
              One report, three detailed assessments. Get separate scores for
              Excellence, Claims and Design, with supporting evidence and
              practical recommendations.
            </p>
          )}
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
                  <dt>{access.bundle ? "Package price" : "Standard price"}</dt>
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
                  ? tier === "ultimate"
                    ? "Start Ultimate AI — £0.00"
                    : "Confirm upgrade — £0.00"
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
          onClick={() => {
            setError("");
            setCompletion(true);
          }}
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
        ultimateReader: !!bundleReports.length,
        generationPending: confirmed || !!active,
        foundingFullyAllocated: remaining === 0 && !foundingSession,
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
      {children(
        showcase ? (
          <div ref={offerRef}>
            <SnapshotOffers
              review={review}
              remaining={remaining}
              checkout={panel}
              busy={busy || switching}
              founderMode={founderMode}
              founderInUserMode={founderInUserMode}
              switchError={switchError}
              loading={!level && !readError}
              hideDock={!!session || completion || !!orderId || !level}
              select={
                founderInUserMode ||
                (level === "everyday" &&
                  access.bundle &&
                  (founderMode ||
                    (selling && (terms?.available.ultimate ?? true))) &&
                  !ownedTiers.includes("ultimate"))
                  ? (at) => select("ultimate", at)
                  : undefined
              }
              onSeen={() => track("offer", "bottom")}
            />
          </div>
        ) : (
          panel
        ),
      )}
      {!bundleReports.length &&
        (confirmed || dockReport) &&
        !session &&
        !completion && (
          <ReviewDock label="Assessment generation">
            <div role="status">
              <strong>
                {(confirmed || active) && (
                  <span
                    aria-hidden="true"
                    className="processing-ring workspace-progress-ring"
                  />
                )}
                {dockReport?.stopReason
                  ? stopReasons[dockReport.stopReason][0]
                  : dockReport?.generation
                    ? assessmentProgressLabel(dockReport.generation)
                    : "Preparing review"}
              </strong>
              <span>
                {dockReport?.stopReason
                  ? "Order saved. No further payment needed."
                  : dockReport?.processing?.message ||
                    "You can return to your assessment in My Progress."}
              </span>
            </div>
            <a href={dockLink}>
              {dockReport?.stopReason
                ? "Get help"
                : active || confirmed
                  ? "View progress"
                  : "Review options"}
            </a>
          </ReviewDock>
        )}
      {!edition &&
        freeReader &&
        !confirmed &&
        !reports.length &&
        terms &&
        (selling || founderMode) &&
        level === "everyday" &&
        !session &&
        !completion && (
          <ReviewUpgradeBar
            terms={terms}
            founder={founderMode}
            onSelect={(t) => select(t, "bottom")}
            onSeen={() => track("offer", "bottom")}
          />
        )}
    </ReportCommerce.Provider>
  );
}
