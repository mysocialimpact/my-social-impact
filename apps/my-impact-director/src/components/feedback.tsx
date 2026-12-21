"use client";
import { CustomerError } from "@/components/customer-error";
import { clientRequestId } from "@/lib/client-request-id";
import { Arrow } from "./icons";
import { upgradeBarriers } from "@/lib/feedback-input";
import { ReportCommerce } from "./report-commercial";
import { useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "./session";

export function PublicFeedback() {
  const path = usePathname();
  const [mounted, setMounted] = useState(false);

  // The deployment can prerender a different pathname from the browser URL.
  useEffect(() => setMounted(true), []);

  if (
    !mounted ||
    !path ||
    path === "/reviews" ||
    path === "/bespoke-solutions/brief" ||
    /^\/(admin|founder|feedback|access|open|account)(\/|$)/.test(path) ||
    path.endsWith("/source")
  )
    return null;
  const isReview = /^\/reviews\/([a-f\d-]{36})$/i.exec(path)?.[1];
  if (isReview) return null;
  return <Feedback key={path} from={path} />;
}
export function disputeFinding(section: string) {
  window.dispatchEvent(
    new CustomEvent("mid-feedback-dispute", { detail: section }),
  );
}
export function Feedback({
  from,
  uploadIssue = false,
  reviewId,
  dedicated = false,
  fullReview = false,
  preview = false,
}: {
  from: string;
  uploadIssue?: boolean;
  reviewId?: string;
  dedicated?: boolean;
  fullReview?: boolean;
  preview?: boolean;
}) {
  const commerce = useContext(ReportCommerce);
  const [barrier, setBarrier] = useState("");
  const relevantBarrier =
    fullReview && commerce?.askUpgradeBarrier ? barrier : "";
  const [rating, setRating] = useState<number | null>(null),
    [hover, setHover] = useState(0),
    [comment, setComment] = useState(
      uploadIssue ? "I couldn’t upload my impact report. " : "",
    ),
    [email, setEmail] = useState(""),
    [consent, setConsent] = useState(false),
    [score, setScore] = useState<{ average: number; count: number } | null>(
      null,
    ),
    [section, setSection] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const memo = useRef({ body: "", id: "" }),
    locked = useRef(false),
    reportDisclosure = useRef<HTMLDetailsElement>(null),
    note = useRef<HTMLTextAreaElement>(null),
    thanks = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function dispute(e: Event) {
      if (reportDisclosure.current) reportDisclosure.current.open = true;
      setSection((e as CustomEvent<string>).detail);
      setSent(false);
      requestAnimationFrame(() => note.current?.focus());
    }
    const revealLinkedFeedback = () => {
      if (
        reportDisclosure.current &&
        window.location.hash === "#public-feedback"
      )
        reportDisclosure.current.open = true;
    };
    revealLinkedFeedback();
    window.addEventListener("hashchange", revealLinkedFeedback);
    window.addEventListener("mid-feedback-dispute", dispute);
    return () => {
      window.removeEventListener("mid-feedback-dispute", dispute);
      window.removeEventListener("hashchange", revealLinkedFeedback);
    };
  }, []);
  useEffect(() => {
    if (sent) thanks.current?.focus({ preventScroll: true });
  }, [sent]);
  useEffect(() => {
    if (from !== "/") return;
    const controller = new AbortController();
    fetch("/api/feedback/community", { signal: controller.signal })
      .then(async (response) =>
        response.ok ? (await response.json()).score : null,
      )
      .then((value) => {
        if (!controller.signal.aborted) setScore(value);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [from]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (
      preview ||
      locked.current ||
      (!rating && !comment.trim() && !relevantBarrier)
    )
      return;
    locked.current = true;
    setBusy(true);
    setError("");
    const sharedToken =
      from === "/shared" &&
      /^[\w-]{36}\.[\w-]{43}$/.test(window.location.hash.slice(1))
        ? window.location.hash.slice(1)
        : undefined;
    const body = {
      ...(fullReview ? { usefulness: true } : {}),
      ...(relevantBarrier ? { upgradeBarrier: relevantBarrier } : {}),
      sharedToken,
      rating,
      comment,
      email: consent ? email.trim() : "",
      consent: !!email.trim() && consent,
      page: from,
      reviewId,
      section,
      website: new FormData(e.currentTarget).get("website"),
    };
    if (memo.current.body !== JSON.stringify(body))
      memo.current = { body: JSON.stringify(body), id: clientRequestId() };
    try {
      await api("/api/visitor", { method: "POST" });
      const result = await api("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, requestId: memo.current.id }),
      });
      if (!result.saved || result.id !== memo.current.id)
        throw Error("We couldn’t confirm receipt. Please try again.");
      setSent(true);
      setEmail("");
      setConsent(false);
      setRating(null);
      setComment("");
      setSection("");
      setBarrier("");
      memo.current = { body: "", id: "" };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  const Heading = dedicated ? "h1" : "h2";
  const compact =
    !dedicated &&
    Boolean(
      reviewId ||
      from === "/" ||
      from === "/get-started" ||
      from === "/bespoke-solutions",
    );
  const form = (
    <section
      className="listening"
      aria-labelledby="feedback-title"
      id={compact ? undefined : "public-feedback"}
      data-chapter={compact ? undefined : "Feedback"}
    >
      <div className="listening-inner">
        <div className="listening-intro">
          <div>
            <Heading id="feedback-title">
              <svg
                aria-hidden="true"
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              >
                <path d="M21.5 11.5a9.5 9.5 0 0 1-14 8.4L2 21l1.2-5.1A9.5 9.5 0 1 1 21.5 11.5Z" />
                <path d="M12 15.5s-4.5-2.8-4.5-5.4a2.4 2.4 0 0 1 4.5-1.2 2.4 2.4 0 0 1 4.5 1.2c0 2.6-4.5 5.4-4.5 5.4Z" />
              </svg>
              {fullReview
                ? "Help us make your Impact Director better."
                : "Help shape My Impact Director."}
            </Heading>
            <p>
              {fullReview
                ? "Your feedback goes directly to our founding team. Tell us what helped, what you would change or where you disagree with the assessment."
                : "Tell us what worked and what you’d change."}
            </p>
          </div>
          <p className="community-rating">
            {from === "/" &&
              (score
                ? `${score.average.toFixed(1)} / 5 from ${score.count} verified customers. `
                : "We’ll show the average after five verified customer ratings. ")}
            Your comment stays private.
          </p>
        </div>
        <div className="feedback-sheet">
          {sent ? (
            <div
              className="listening-thanks"
              tabIndex={-1}
              ref={thanks}
              role="status"
            >
              <h3>Thank you for your feedback.</h3>
              <p>Your feedback is saved.</p>
            </div>
          ) : (
            <form className="listening-form" onSubmit={submit}>
              <fieldset disabled={busy}>
                <legend>
                  {fullReview
                    ? "How useful has your review been?"
                    : "How would you rate My Impact Director?"}
                </legend>
                {fullReview ? (
                  <label>
                    <select
                      aria-label="How useful has your review been?"
                      value={rating ?? ""}
                      onChange={(e) =>
                        setRating(Number(e.target.value) || null)
                      }
                    >
                      <option value="">Choose a response (optional)</option>
                      {[
                        "Very useful",
                        "Quite useful",
                        "Somewhat useful",
                        "Not particularly useful",
                        "Not useful at all",
                      ].map((label, i) => (
                        <option key={label} value={5 - i}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <div
                    className="listening-stars"
                    onMouseLeave={() => setHover(0)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <label
                        key={n}
                        onMouseEnter={() => setHover(n)}
                        data-filled={(hover || rating || 0) >= n}
                      >
                        <input
                          type="radio"
                          name="rating"
                          aria-label={n + " " + (n === 1 ? "star" : "stars")}
                          checked={rating === n}
                          onChange={() => setRating(n)}
                        />
                        <svg
                          aria-hidden="true"
                          width="30"
                          height="30"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinejoin="round"
                        >
                          <path d="m12 2 3.1 6.4 7 1-5.1 5 1.2 7L12 18l-6.2 3.4 1.2-7-5.1-5 7-1L12 2Z" />
                        </svg>
                      </label>
                    ))}
                    {rating && (
                      <button
                        type="button"
                        className="clear-rating"
                        onClick={() => setRating(null)}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
              </fieldset>
              {(!fullReview || section) && (reviewId || from === "/shared") ? (
                <label>
                  What is this about?
                  <select
                    disabled={busy}
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                  >
                    <option value="">The overall experience</option>
                    <option value="score">A score I disagree with</option>
                    <option value="finding">An unsupported finding</option>
                    <option value="clarity">An unclear explanation</option>
                    <option value="usability">Using the report</option>
                    {section.startsWith("criterion-") && (
                      <option value={section}>
                        Finding {section.slice(10)}
                      </option>
                    )}
                  </select>
                </label>
              ) : null}
              <label>
                <span className="field-heading">
                  {fullReview
                    ? "What would make My Impact Director more valuable to you? (optional)"
                    : "Your thoughts (optional)"}
                </span>
                <textarea
                  disabled={busy}
                  ref={note}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={3000}
                  rows={3}
                  placeholder="What went well? What could we do better?"
                />
              </label>
              {fullReview && commerce?.askUpgradeBarrier && (
                <label>
                  Is anything holding you back from a more detailed review?
                  <select
                    disabled={busy}
                    value={barrier}
                    onChange={(e) => setBarrier(e.target.value)}
                  >
                    <option value="">Choose a response (optional)</option>
                    {upgradeBarriers.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="reply-choice">
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={busy}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    if (!e.target.checked) setEmail("");
                  }}
                />
                I’d like the team to reply
              </label>
              {consent && (
                <label>
                  Email for a reply
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={254}
                    disabled={busy}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.org"
                  />
                </label>
              )}
              <label className="feedback-trap" aria-hidden="true">
                Website
                <input tabIndex={-1} name="website" autoComplete="off" />
              </label>
              {error && <CustomerError message={error} />}
              <button
                disabled={
                  preview ||
                  busy ||
                  (!rating && !comment.trim() && !relevantBarrier)
                }
                className="feedback-send"
              >
                {busy
                  ? "Sending…"
                  : fullReview
                    ? "Send feedback to the founding team"
                    : "Send feedback"}{" "}
                <Arrow diagonal />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
  if (!compact) return form;
  return (
    <details
      ref={reportDisclosure}
      className="report-feedback-disclosure"
      id="public-feedback"
      data-chapter="Feedback"
    >
      <summary>
        {fullReview
          ? "Help us make your Impact Director better."
          : reviewId
            ? "Give feedback on this review"
            : "Give feedback on My Impact Director"}
      </summary>
      {form}
    </details>
  );
}
