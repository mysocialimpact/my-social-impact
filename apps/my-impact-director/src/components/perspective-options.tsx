"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { frameworkLogos, frameworkNames, type Framework } from "@/lib/rubric";
import { bundleProposition } from "@/lib/review-proposition";
import "./perspective-options.css";

const introductions = {
  claims: {
    heading: "How credible are your impact claims?",
    method:
      "When you say something changed, can a reader follow the evidence? The Claims Code looks at the strength of your sources, whether the wording goes further than the evidence, and how openly you explain uncertainty.",
    benefit:
      "See which claims you can make with confidence and where a clearer qualification or a better source would help readers trust what you say.",
  },
  report: {
    heading: "Great impact deserves great communication.",
    method:
      "Premium visual AI examines selected pages of your PDF as a reader sees them. It looks at layout, type, charts and the order in which the story unfolds. Those relationships carry meaning that extracted text alone cannot show.",
    benefit:
      "Find practical ways to make key findings easier to spot, charts easier to read and your story more accessible to readers.",
  },
  excellence: {
    heading: "How does your organisation learn from its impact?",
    method:
      "Social Impact Excellence follows the thread from purpose and leadership through data, delivery and communications. It looks for where your report shows who makes decisions and how evidence informs them.",
    benefit:
      "Help trustees, funders and colleagues see how learning shapes your work. Find places where an example of a decision or a change in practice would make that clearer.",
  },
} satisfies Record<
  Framework,
  { heading: string; method: string; benefit: string }
>;

export function PerspectiveOptions({
  framework,
  reviewId,
  href,
  freePerspective,
}: {
  framework: Framework;
  reviewId?: string;
  href: string;
  freePerspective?: Framework | null;
}) {
  const [display, setDisplay] = useState<"closed" | "dialog" | "inline">(
    "closed",
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const visit = useRef<string | null>(null);
  const title = useId();
  const panel = useId();
  useEffect(() => {
    if (display !== "dialog") return;
    const el = dialog.current;
    if (!el) return;
    try {
      el.showModal();
    } catch {
      // Older webviews and embedded documents can lack or disallow native modals.
      setDisplay("inline");
      return;
    }
    return () => {
      if (el.open) el.close();
    };
  }, [display]);
  function dismiss() {
    setDisplay("closed");
    trigger.current?.focus({ preventScroll: true });
  }
  const intro = introductions[framework];
  const contents = (
    <>
      <div className="perspective-dialog-heading">
        <Image src={frameworkLogos[framework]} width={46} height={46} alt="" />
        <span>{frameworkNames[framework]}</span>
        <button
          type="button"
          className="perspective-close"
          onClick={dismiss}
          aria-label="Close perspective details"
        >
          ×
        </button>
      </div>
      <h2 id={title}>{intro.heading}</h2>
      <p>{intro.method}</p>
      <p>{intro.benefit}</p>
      <div className="perspective-bundle">
        <h3>{bundleProposition}</h3>
        <p>
          {freePerspective ? (
            <>
              Your upgrade includes a deeper {frameworkNames[freePerspective]}{" "}
              review of this report, alongside detailed findings and practical
              recommendations from the other two perspectives.
            </>
          ) : (
            <>
              Every paid level reviews your report from all three perspectives,
              with deeper evidence analysis and practical recommendations.
            </>
          )}
        </p>
        <Link
          className="button primary"
          href={href}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const destination = new URL(href, location.href);
            const target =
              destination.pathname === location.pathname &&
              document.getElementById(destination.hash.slice(1));
            if (target) {
              e.preventDefault();
              if (location.hash !== destination.hash)
                history.pushState(null, "", destination.hash);
              if (dialog.current?.open) dialog.current.close();
              if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
              target.focus({ preventScroll: true });
              target.scrollIntoView({ block: "start" });
            }
            setDisplay("closed");
          }}
        >
          Compare upgrade options <span aria-hidden="true">→</span>
        </Link>
      </div>
    </>
  );
  return (
    <>
      <button
        className="perspective-trigger"
        type="button"
        ref={trigger}
        aria-expanded={display !== "closed"}
        aria-controls={display !== "closed" ? panel : undefined}
        aria-haspopup={display === "inline" ? undefined : "dialog"}
        aria-label={"See options — " + frameworkNames[framework]}
        onClick={() => {
          if (display !== "closed") {
            dismiss();
            return;
          }
          setDisplay(
            typeof HTMLDialogElement !== "undefined" &&
              typeof HTMLDialogElement.prototype.showModal === "function"
              ? "dialog"
              : "inline",
          );
          if (
            reviewId &&
            !visit.current &&
            typeof globalThis.crypto?.randomUUID === "function"
          ) {
            visit.current = crypto.randomUUID();
            void fetch("/api/assessment-checkout/engagement", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                stage: "perspective",
                review: reviewId,
                perspective: framework,
                visit: visit.current,
              }),
              keepalive: true,
            }).catch(() => {});
          }
        }}
      >
        See options
      </button>
      {display === "dialog" && (
        <dialog
          id={panel}
          className="perspective-dialog"
          ref={dialog}
          aria-labelledby={title}
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
          onClick={(e) => {
            if (e.target !== e.currentTarget) return;
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              dismiss();
          }}
        >
          {contents}
        </dialog>
      )}
      {display === "inline" && (
        <section
          id={panel}
          className="perspective-dialog perspective-inline"
          aria-labelledby={title}
          onKeyDown={(e) => {
            if (e.key === "Escape") dismiss();
          }}
        >
          {contents}
        </section>
      )}
    </>
  );
}
