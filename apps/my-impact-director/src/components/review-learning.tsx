"use client";
import { CustomerError } from "@/components/customer-error";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ExcellenceIntro } from "./excellence-intro";
import { ProcessingStatus } from "./processing-status";
import type { Processing } from "@/lib/review-timing";
import Link from "next/link";
import Image from "next/image";
import { REPORT_VERSION } from "@/lib/report-methodology";
import { learningSlides } from "@/lib/review-learning";
import { frameworkNames, frameworkLogos, type Framework } from "@/lib/rubric";

export type LearningPositions = Record<Framework, number>;

export function ReviewLearning({
  framework: initial,
  version,
  onClose,
  progressLabel,
  onFrameworkChange,
  state,
  onViewResults,
  onRetry,
  busy,
  failure,
  snapshot = false,
  embedded = false,
  processing,
  connectionIssue,
  savedPositions,
  onPositionChange,
}: {
  framework: Framework;
  onClose?: () => void;
  progressLabel?: string;
  onFrameworkChange?: (f: Framework) => void;
  version: string;
  state: "preparing" | "ready" | "failed";
  onViewResults: () => void;
  onRetry: () => void;
  busy: boolean;
  failure?: string | null;
  snapshot?: boolean;
  embedded?: boolean;
  processing?: Processing | null;
  connectionIssue?: string;
  savedPositions?: LearningPositions;
  onPositionChange?: (positions: LearningPositions) => void;
}) {
  const [framework, setFramework] = useState(initial);
  const [positions, setPositions] = useState({
    excellence: 0,
    claims: 0,
    report: 0,
  });
  const currentPositions = savedPositions ?? positions;
  const step = currentPositions[framework];
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [direction, setDirection] = useState("forward");
  const heading = useRef<HTMLHeadingElement>(null);
  const deck = useRef<HTMLElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const visited = useRef(false);
  const slides = learningSlides(
    framework,
    framework === "report" && initial !== "report" ? REPORT_VERSION : version,
  );
  useLayoutEffect(() => {
    const element = deck.current;
    const frame = element?.closest<HTMLElement>(".immersive-review");
    if (!element || !frame) return;
    const measure = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      const height = window.visualViewport?.height || window.innerHeight;
      frame.style.setProperty(
        "--learning-available-height",
        `${Math.max(0, Math.floor(height - top))}px`,
      );
    };
    let pendingFrame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = requestAnimationFrame(measure);
    });
    // The workspace may finish loading after the review. Observing its parent
    // also covers that replacement and changes in the tracker’s height.
    for (const selector of [".campaign-header", ".report-workspace"]) {
      const target = document.querySelector(selector);
      if (target) observer.observe(target);
    }
    measure();
    window.addEventListener("resize", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(pendingFrame);
      window.removeEventListener("resize", measure);
      window.visualViewport?.removeEventListener("resize", measure);
      frame.style.removeProperty("--learning-available-height");
    };
  }, []);
  const go = useCallback(
    (value: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, value));
      if (next === step) return;
      setDirection(next < step ? "backward" : "forward");
      (onPositionChange ?? setPositions)({
        ...currentPositions,
        [framework]: next,
      });
    },
    [step, slides.length, framework, currentPositions, onPositionChange],
  );
  useEffect(() => {
    if (visited.current) heading.current?.focus({ preventScroll: true });
    visited.current = true;
    scroll.current?.scrollTo({ top: 0 });
  }, [step, framework]);
  useEffect(() => {
    const navigate = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (embedded && !onClose && !deck.current?.contains(target)) return;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        target.isContentEditable ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      )
        return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        go(step + (event.key === "ArrowRight" ? 1 : -1));
      }
    };
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [go, step, embedded, onClose]);
  const slide = slides[step];
  const intro = step === 0;
  const headline =
    intro &&
    state !== "preparing" &&
    slide.headline === "WE’RE PREPARING YOUR REVIEW."
      ? "DISCOVER HOW WE ASSESS IT."
      : slide.headline;
  const explanation =
    intro && state === "preparing"
      ? "Whilst your Impact Director prepares your review, " +
        slide.explanation.charAt(0).toLowerCase() +
        slide.explanation.slice(1)
      : slide.explanation;
  return (
    <section
      ref={deck}
      className="learning-deck"
      aria-label={`${frameworkNames[framework]} methodology`}
      data-step={step}
      data-tone={step % 2 === 0 ? "navy" : "orange"}
    >
      <header className="learning-toolbar">
        <div className="learning-identity">
          {onClose ? (
            <button type="button" className="learning-close" onClick={onClose}>
              ← Back to my review
            </button>
          ) : (
            <Link href="/reviews" className="learning-back">
              ← My Progress
            </Link>
          )}
          <div className="learning-product">
            <Image
              src={
                framework === "report"
                  ? "/brand/impact-design-review-transparent.png"
                  : frameworkLogos[framework]
              }
              alt=""
              width={40}
              height={40}
            />
            <h1>{frameworkNames[framework]}</h1>
          </div>
        </div>
        <div className={`learning-status is-${state}`}>
          {state === "preparing" && processing && (
            <ProcessingStatus progress={processing} />
          )}
          <div role="status">
            {!(state === "preparing" && processing) && (
              <strong>
                <span className="learning-status-dot" aria-hidden="true" />
                {progressLabel ??
                  (state === "ready"
                    ? snapshot
                      ? "Your snapshot is ready."
                      : "Your results are ready."
                    : state === "failed"
                      ? "Your review needs attention."
                      : snapshot
                        ? "Preparing your free snapshot."
                        : "Preparing your report.")}
              </strong>
            )}
          </div>
          {connectionIssue && <CustomerError message={connectionIssue} />}
          {state === "ready" ? (
            <button onClick={onViewResults} className="learning-results">
              {snapshot ? "View free snapshot →" : "View results →"}
            </button>
          ) : onClose ? (
            <button onClick={state === "failed" ? onViewResults : onClose}>
              {state === "failed" ? "Get help" : "View progress"}
            </button>
          ) : state === "failed" ? (
            <>
              {snapshot && (
                <span>
                  Retry this saved report for free. You won’t need another
                  upload or purchase.
                </span>
              )}
              <button onClick={onRetry} disabled={busy}>
                {busy ? "Retrying…" : "Retry saved review"}
              </button>
              <CustomerError unexpected message={failure}>
                <Link href="/reviews">Return to saved results →</Link>
                <Link href="/review">Change report →</Link>
              </CustomerError>
            </>
          ) : (
            <span>Processing continues if you leave.</span>
          )}
        </div>
        <div className="learning-navigation">
          <p className="learning-position" aria-live="polite">
            <span>
              {String(step + 1).padStart(2, "0")} /{" "}
              {String(slides.length).padStart(2, "0")}
            </span>{" "}
            — {slide.label}
          </p>
          <nav aria-label="Educational slides">
            <button disabled={step === 0} onClick={() => go(step - 1)}>
              ← Previous
            </button>
            <button
              disabled={step === slides.length - 1}
              onClick={() => go(step + 1)}
            >
              Next →
            </button>
          </nav>
        </div>
        {(snapshot || embedded) && (
          <nav
            aria-label="Choose a methodology presentation"
            className="deck-picker"
          >
            {(["excellence", "claims", "report"] as const).map((f) => (
              <button
                type="button"
                key={f}
                aria-pressed={framework === f}
                aria-label={frameworkNames[f]}
                onClick={() => {
                  setFramework(f);
                  onFrameworkChange?.(f);
                }}
              >
                <span>{frameworkNames[f]}</span>
                <b>
                  {f === "excellence"
                    ? "Excellence"
                    : f === "claims"
                      ? "Claims Code"
                      : "Design Review"}
                </b>
              </button>
            ))}
          </nav>
        )}
      </header>
      <div
        ref={scroll}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const origin = touch.current;
          touch.current = null;
          if (!origin || e.touches.length) return;
          const dx = e.changedTouches[0].clientX - origin.x,
            dy = e.changedTouches[0].clientY - origin.y;
          if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.6))
            go(step + (dx < 0 ? 1 : -1));
        }}
        className="learning-canvas"
        tabIndex={0}
        aria-label="Methodology slide"
      >
        <div
          className={`learning-slide enter-${direction}`}
          key={framework + step}
        >
          {intro && (snapshot || embedded) && framework === "excellence" ? (
            <ExcellenceIntro onExplore={go} />
          ) : (
            <div className="learning-statement">
              <h2 ref={heading} tabIndex={-1}>
                {headline}
              </h2>
              <p className="learning-explanation">
                {slide.why && (
                  <span className="learning-copy-label">
                    What we’re looking for
                  </span>
                )}
                {explanation}
              </p>
              {slide.why && (
                <p className="learning-why">
                  <span className="learning-copy-label">Why it matters</span>
                  {slide.why}
                </p>
              )}
              {slide.example && (
                <blockquote>
                  <span>For example</span>
                  {slide.example}
                </blockquote>
              )}
              {intro && (
                <p className="learning-next">
                  Next:{" "}
                  {slides[1].label === "Readability and hierarchy"
                    ? "Readability"
                    : slides[1].label}
                  .
                </p>
              )}
              {step === slides.length - 1 && (
                <a
                  className="learning-more"
                  href={
                    slide.href ||
                    (framework === "excellence"
                      ? "https://socialimpactexcellence.org"
                      : "https://www.mysocialimpact.org")
                  }
                >
                  {slide.linkLabel || "Explore My Social Impact ↗"}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
