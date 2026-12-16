"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  assessmentPrices,
  consultationDeposit,
  assessmentTierNames,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import { money } from "@/lib/review-offers";
import type { Placement } from "@/lib/commercial-placements";
import { frameworkNames, type Framework } from "@/lib/rubric";
import { ReviewUpgradeExample } from "./review-upgrade-example";

type Commerce = {
  askUpgradeBarrier?: boolean;
  generationPending?: boolean;
  pricePolicy?: import("@/lib/commercial-policy-types").BundlePriceTerms;
  level: string;
  founderPreview: boolean;
  ownedTiers?: AssessmentTier[];
  credit: number;
  booking: boolean;
  founding: { code: string; discount: number } | null;
  selling: boolean;
  busy: boolean;
  track: (stage: "view" | "offer", at?: Placement) => void;
  select: (tier: AssessmentTier, placement: Placement) => void;
};
export const ReportCommerce = createContext<Commerce | null>(null);
const levelName = (level: string) =>
  assessmentTierNames[level as AssessmentTier] || "Everyday AI";
function eligible(c: Commerce, t: AssessmentTier) {
  return (
    c.selling &&
    !c.ownedTiers?.includes(t) &&
    (c.founderPreview ||
      (["everyday", "advanced", "ultimate", "human"].indexOf(c.level) >= 0 &&
        ["everyday", "advanced", "ultimate", "human"].indexOf(c.level) <
          ["everyday", "advanced", "ultimate", "human"].indexOf(t))) &&
    (t !== "human" || c.booking)
  );
}
function price(c: Commerce, t: AssessmentTier) {
  if (c.founderPreview)
    return money(c.pricePolicy?.suggested[t] ?? assessmentPrices[t]);
  return money(
    Math.max(
      0,
      assessmentPrices[t] -
        c.credit -
        (t === "human" ? c.founding?.discount || 0 : 0),
    ),
  );
}
function Action({
  tier,
  at,
  children,
}: {
  tier: AssessmentTier;
  at: Placement;
  children: React.ReactNode;
}) {
  const c = useContext(ReportCommerce);
  const button = useRef<HTMLButtonElement>(null),
    track = c?.track;
  const available = !!c && eligible(c, tier);
  useEffect(() => {
    if (!button.current || !available || !track) return;
    let visible = false;
    const seen = () => {
      if (visible && document.visibilityState === "visible") track("offer", at);
    };
    const observer = new IntersectionObserver(
      ([item]) => {
        visible = item.isIntersecting && item.intersectionRatio >= 0.5;
        seen();
      },
      { threshold: 0.5 },
    );
    observer.observe(button.current);
    document.addEventListener("visibilitychange", seen);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", seen);
    };
  }, [track, available, at]);
  if (!c || !eligible(c, tier)) return null;
  return (
    <button
      type="button"
      ref={button}
      data-tier={tier}
      disabled={c.busy}
      onClick={() => c.select(tier, at)}
    >
      {children}
    </button>
  );
}
export function CommercialTop({
  framework,
  organisation,
}: {
  framework: Framework;
  organisation: string;
}) {
  const c = useContext(ReportCommerce);
  const track = c?.track;
  useEffect(() => {
    if (!track || !c?.level || c.founderPreview) return;
    const show = () => {
      if (document.visibilityState === "visible") track("view");
    };
    show();
    document.addEventListener("visibilitychange", show);
    return () => document.removeEventListener("visibilitychange", show);
  }, [track, c?.level, c?.founderPreview]);
  if (!c?.level)
    return (
      <section id="commercial-top" className="commercial-spread">
        <p className="commercial-kicker">Report upgrade options</p>
        <h2>{frameworkNames[framework]}</h2>
        <a href="#assessment-scores">Read my assessment ↓</a> ·{" "}
        <a href="/pricing#ai">
          Compare upgrades from {money(assessmentPrices.advanced)}
        </a>
      </section>
    );
  const levels = (["advanced", "ultimate", "human"] as const).filter((t) =>
    eligible(c, t),
  );
  return (
    <section
      id="commercial-top"
      className="commercial-spread"
      aria-labelledby="commercial-heading"
    >
      <div className="commercial-intro">
        <div>
          <p className="commercial-kicker">
            {levelName(c.level)} ·{" "}
            {c.level === "everyday"
              ? "Your free assessment"
              : "Your purchased assessment"}
            {c.founderPreview && " · Founder mode"}
          </p>
          <h2 id="commercial-heading">
            {levels.length ? (
              <>
                Upgrade your <em>assessment.</em>
              </>
            ) : (
              "Your assessment and next steps"
            )}
          </h2>
        </div>
        <a href="#assessment-scores">Read my assessment ↓</a>
      </div>
      {!!levels.length && (
        <>
          <p className="commercial-scope">
            {organisation && <strong>{organisation} · </strong>}A second reading
            of {frameworkNames[framework]}. Your original assessment stays
            available.
          </p>
          <div className="commercial-tiers">
            {levels.map((t) => (
              <div key={t} className={"commercial-tier " + t}>
                <h3>
                  {levelName(t)}
                  {t === "human" ? " + Ultimate AI" : ""}
                </h3>
                <strong>{price(c, t)}</strong>
                <small>
                  {t === "human"
                    ? (c.founding ? "Founding price" : "Consultation package") +
                      (c.credit ? " after credit" : "")
                    : c.credit
                      ? "Additional payment"
                      : "One framework"}
                </small>
                <p>
                  {t === "advanced"
                    ? "Examine the evidence behind five findings and see what to change."
                    : t === "ultimate"
                      ? "Our recommended digital review weighs conflicting evidence and alternative explanations."
                      : "15 minutes’ preparation, a 30-minute consultation and written next steps."}
                </p>
                {t === "human" && (
                  <small>
                    {c.founding && (
                      <>Standard {money(assessmentPrices.human)}. </>
                    )}
                    {money(consultationDeposit)} deposit when booking.
                  </small>
                )}
                <Action tier={t} at="top">
                  {t === "human"
                    ? "Choose a time"
                    : t === "ultimate"
                      ? "Choose Ultimate"
                      : "Choose Advanced"}
                </Action>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
export function CommercialInsight({
  opportunities,
}: {
  opportunities: string[];
}) {
  const c = useContext(ReportCommerce),
    items = opportunities.filter((v) => v.trim()).slice(0, 2);
  if (!c || !eligible(c, "ultimate") || !items.length) return null;
  return (
    <aside className="commercial-insight">
      <h3>Worth a closer look</h3>
      <p>Your assessment identified these opportunities.</p>
      <ul>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
      <Action tier="ultimate" at="insight">
        Explore these findings with Ultimate · {price(c, "ultimate")}
      </Action>
    </aside>
  );
}
export function CommercialBottom({ framework }: { framework: Framework }) {
  const c = useContext(ReportCommerce);
  return (
    <section id="commercial-bottom" className="commercial-close">
      <p className="commercial-kicker">Your next step</p>
      <h2>
        From findings <em>to action.</em>
      </h2>
      {c && eligible(c, "ultimate") && (
        <>
          <p>
            Get five source-linked findings, the uncertainties that matter and a
            practical change for each.
          </p>
          <Action tier="ultimate" at="bottom">
            Choose Ultimate AI · {price(c, "ultimate")}
          </Action>{" "}
          <Action tier="advanced" at="bottom">
            Advanced AI · {price(c, "advanced")}
          </Action>
        </>
      )}
      {c && eligible(c, "human") && (
        <p>
          <Action tier="human" at="bottom">
            Discuss this report with Marcus · {price(c, "human")}
          </Action>
        </p>
      )}
      <p>
        Need help putting the findings into practice?{" "}
        <a href="/pricing#report-services">Report development</a> ·{" "}
        <a href="/your-impact-director">Ongoing Impact Director support</a>
      </p>
      <details>
        <summary>
          Compare real feedback from the free and Advanced models
        </summary>
        <ReviewUpgradeExample framework={framework} />
        <p>
          {framework === "report"
            ? "The paid model uses the original visual observations and does not inspect the images again."
            : "The follow-up uses the existing findings and selected source passages."}{" "}
          A second reading can reach the same conclusion. Your original score
          stays the same.
        </p>
      </details>
      {c && eligible(c, "advanced") && (
        <p className="commercial-footnote">
          Paid assessments help keep Everyday AI free for other organisations.
        </p>
      )}
    </section>
  );
}
export function MobileUpgrade() {
  const c = useContext(ReportCommerce),
    [reading, setReading] = useState(false);
  useEffect(() => {
    const read = () => {
      const top = document.getElementById("commercial-top"),
        end = document.getElementById("commercial-bottom");
      setReading(
        !!top &&
          top.getBoundingClientRect().bottom < 0 &&
          !!end &&
          end.getBoundingClientRect().top > innerHeight,
      );
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [c?.level]);
  return reading && c && eligible(c, "ultimate") ? (
    <div className="commercial-mobile">
      <Action tier="ultimate" at="mobile">
        Ultimate · {price(c, "ultimate")}
      </Action>
    </div>
  ) : null;
}
