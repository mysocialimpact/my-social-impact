"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  assessmentTiers,
  assessmentTierNames,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import type { BundlePriceTerms } from "@/lib/commercial-policy-types";
import { bundleProposition } from "@/lib/review-proposition";
import { money } from "@/lib/review-offers";
export function ReviewUpgradeBar({
  terms,
  booking,
  founder = false,
  onSelect,
  onSeen,
}: {
  terms: BundlePriceTerms;
  booking: boolean;
  founder?: boolean;
  onSelect: (t: AssessmentTier) => void;
  onSeen: () => void;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  useEffect(() => {
    if (document.visibilityState === "visible") onSeen();
  }, [onSeen]);
  return (
    <ReviewDock label="Upgrade your free review" open={open}>
      <div>
        <strong className="dock-proposition">{bundleProposition}</strong>
        <strong className="dock-compact-title">
          Upgrade all three perspectives
        </strong>
        <span>Go deeper on your free review and explore the other two.</span>
      </div>
      <button
        ref={toggle}
        className="dock-toggle"
        aria-expanded={open}
        aria-controls="dock-options"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close options" : "Explore upgrades"}
      </button>
      <nav id="dock-options" aria-label="Paid review options">
        {assessmentTiers.map((t) =>
          !founder && (!terms.available[t] || (t === "human" && !booking)) ? (
            <a href="/contact" key={t}>
              {assessmentTierNames[t]} <small>Enquire</small>
            </a>
          ) : (
            <button
              key={t}
              className={t === "ultimate" ? "recommended" : ""}
              onClick={() => {
                setOpen(false);
                onSelect(t);
              }}
            >
              {assessmentTierNames[t]}{" "}
              <small>
                {t === "ultimate" ? "Recommended · " : ""}Suggested{" "}
                {money(terms.suggested[t])}
              </small>
            </button>
          ),
        )}
      </nav>
    </ReviewDock>
  );
}

export function ReviewDock({
  children,
  label,
  open,
}: {
  children: ReactNode;
  label: string;
  open?: boolean;
}) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const size = () =>
      document.documentElement.style.setProperty(
        "--review-dock-height",
        el.offsetHeight + "px",
      );
    size();
    const observer = new ResizeObserver(size);
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--review-dock-height");
    };
  }, []);
  return (
    <aside
      ref={bar}
      className="review-upgrade-bar"
      aria-label={label}
      data-open={open}
    >
      {children}
    </aside>
  );
}
