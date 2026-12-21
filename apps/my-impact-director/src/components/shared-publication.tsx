"use client";
import { responseMessage } from "@/lib/customer-message";
import { CustomerError } from "@/components/customer-error";
import type { SharedUltimate } from "@/lib/publication-sharing";
import { PageHero } from "./page-hero";
import { useEffect, useState } from "react";
import type { ReviewResult } from "@/lib/pipeline";
import { SnapshotScores } from "./snapshot-results";
import { ReportPublication } from "./report-publication";
import { ReviewMethodology } from "./report-intelligence";
import { IntelligenceOffers } from "./intelligence-offers";
import { REPORT_VERSION } from "@/lib/report-methodology";
import { ReviewResults } from "./review-results";
import { ContextualOffers } from "./contextual-offers";
import { ReviewPreview } from "./review-preview";
import type { ReviewPreviewData } from "@/lib/review-editorial";
import { frameworkNames, type Framework } from "@/lib/rubric";
export function SharedPublication() {
  const [signIn, setSignIn] = useState("");
  const [ultimate, setUltimate] = useState<SharedUltimate[]>([]);
  const [report, setReport] = useState<ReviewResult | null>(null),
    [invitation, setInvitation] = useState<{
      id: string;
      framework: Framework;
      preview: ReviewPreviewData;
    } | null>(null),
    [models, setModels] = useState<string[]>([]),
    [message, setMessage] = useState("Opening the shared report…");
  useEffect(() => {
    let active = true,
      sequence = 0,
      loaded = false;
    async function check() {
      const seq = ++sequence;
      const token = window.location.hash.slice(1);
      try {
        if (!token)
          throw new Error(
            "Use the complete link supplied by the report owner.",
          );
        const response = await fetch("/api/shared-review", {
          method: "POST",
          cache: "no-store",
          credentials: token.startsWith("named.") ? "same-origin" : "omit",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token, statusOnly: loaded }),
        });
        if (!response.ok) {
          const { reference } = await response.json().catch(() => ({}));
          throw new Error(
            responseMessage(
              { reference },
              [401, 403, 404, 410].includes(response.status)
                ? "This link may have expired. Ask the report owner for a new link."
                : "We couldn’t open the shared report. Try again in a moment.",
            ),
          );
        }
        const data = await response.json();
        if (active && seq === sequence && data.signInRequired) {
          loaded = false;
          setReport(null);
          setUltimate([]);
          setSignIn("/login?next=" + encodeURIComponent("/shared#" + token));
          return;
        }
        if (active && seq === sequence) setSignIn("");
        if (active && seq === sequence && data.invitation) {
          loaded = true;
          setInvitation(data.invitation);
        }
        if (active && seq === sequence && data.report) {
          loaded = true;
          setModels(data.assessmentModels || []);
          setReport(data.report);
          setUltimate(data.ultimate ?? []);
        }
      } catch (error) {
        if (active && seq === sequence) {
          loaded = false;
          setReport(null);
          setUltimate([]);
          setSignIn("");
          setInvitation(null);
          setMessage(
            error instanceof Error
              ? error.message
              : "This report could not be opened. Check the link with its owner and try again.",
          );
        }
      }
    }
    function changed() {
      loaded = false;
      setReport(null);
      setUltimate([]);
      setSignIn("");
      setInvitation(null);
      void check();
    }
    function visible() {
      if (!document.hidden) void check();
    }
    void check();
    const timer = setInterval(visible, 30000);
    window.addEventListener("hashchange", changed);
    window.addEventListener("pageshow", visible);
    window.addEventListener("focus", visible);
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("hashchange", changed);
      window.removeEventListener("pageshow", visible);
      window.removeEventListener("focus", visible);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  if (signIn)
    return (
      <PageHero>
        <h1>Open your shared review.</h1>
        <p>Sign in with the email address used for this invitation.</p>
        <a className="button primary" href={signIn}>
          Sign in to view
        </a>
      </PageHero>
    );
  if (invitation)
    return (
      <ReviewPreview
        data={invitation.preview}
        perspective={frameworkNames[invitation.framework]}
        href={"/reviews/invitation/" + invitation.id}
      />
    );
  if (!report?.framework)
    return (
      <PageHero>
        <h1>Shared report</h1>
        {message === "Opening the shared report…" ? (
          <p role="status">{message}</p>
        ) : (
          <CustomerError message={message} />
        )}
      </PageHero>
    );
  if (ultimate.length)
    return (
      <article className="snapshot-reader shared-publication">
        <PageHero>
          <h1>{report.context.title}</h1>
          <p>Ultimate AI · View-only review</p>
        </PageHero>
        {ultimate.map(
          ({ framework, result, scores }) =>
            framework &&
            result && (
              <section key={framework}>
                <h2>{frameworkNames[framework]}</h2>
                <p>
                  <strong>
                    {scores?.overall ?? "Score withheld"}
                    {scores?.overall != null ? "/100" : ""}
                  </strong>{" "}
                  · {scores?.coverage} of {scores?.total} criteria scored
                </p>
                <p>{result.headline}</p>
                <p>{result.summary}</p>
                {result.sections.map((section) => (
                  <details key={section.principle}>
                    <summary>{section.principle}</summary>
                    <p>{section.finding}</p>
                    <p>{section.uncertainty}</p>
                    <p>
                      <strong>Next step</strong> {section.action}
                    </p>
                    {section.criteria?.map((c) => (
                      <details key={c.id}>
                        <summary>
                          {c.question} ·{" "}
                          {c.score == null ? "Unscored" : c.score + "/4"}
                        </summary>
                        <p>{c.rationale}</p>
                        {c.limitation && <p>{c.limitation}</p>}
                        {c.visualPages.length > 0 && (
                          <p>Inspected PDF pages {c.visualPages.join(", ")}</p>
                        )}
                        {c.evidence.map((e) => (
                          <blockquote key={e.page + e.quote}>
                            {e.quote} · PDF page {e.page}
                          </blockquote>
                        ))}
                      </details>
                    ))}
                  </details>
                ))}
              </section>
            ),
        )}
      </article>
    );
  if (report.version.includes("-snapshot-v1-"))
    return (
      <article className="snapshot-reader">
        <SnapshotScores
          result={report}
          framework={report.framework}
          organisation={report.context.organisation}
          title={report.context.title}
          shared
        />
      </article>
    );
  return (
    <div
      className="shared-publication"
      onClick={(e) => {
        const link = (e.target as Element).closest("a[href^='#']");
        const target =
          link && document.getElementById(link.getAttribute("href")!.slice(1));
        if (!target) return;
        e.preventDefault();
        let ancestor: Element | null = target;
        while (ancestor) {
          if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
          ancestor = ancestor.parentElement;
        }
        target.scrollIntoView();
      }}
    >
      <ReportPublication
        result={report}
        framework={report.framework}
        id=""
        models={models}
        upgradeOffer={<IntelligenceOffers framework={report.framework} />}
        hasDetails
      />
      <details
        className="full-review-details"
        id="supporting-evidence"
        data-chapter="Evidence"
      >
        <summary>Explore the complete criterion-level assessment</summary>
        <ReviewResults id="" result={report} appendix />
      </details>
      <ReviewMethodology
        framework={report.framework}
        legacyDesign={report.version !== REPORT_VERSION}
      />
      <ContextualOffers showPortrait={false} framework={report.framework} />
    </div>
  );
}
