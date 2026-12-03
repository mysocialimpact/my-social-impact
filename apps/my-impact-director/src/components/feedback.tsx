"use client";
import { Arrow } from "./icons";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "./session";

export function PublicFeedback() {
  const path = usePathname();
  if (
    !path ||
    /^\/(admin|founder|feedback|access|open|account)(\/|$)/.test(path) ||
    path.endsWith("/source")
  )
    return null;
  const reviewId = /^\/reviews\/([a-f\d-]{36})$/i.exec(path)?.[1];
  return <Feedback key={path} from={path} reviewId={reviewId} />;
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
}: {
  from: string;
  uploadIssue?: boolean;
  reviewId?: string;
  dedicated?: boolean;
}) {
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
    if (locked.current || (!rating && !comment.trim())) return;
    locked.current = true;
    setBusy(true);
    setError("");
    const sharedToken =
      from === "/shared" &&
      /^[\w-]{36}\.[\w-]{43}$/.test(window.location.hash.slice(1))
        ? window.location.hash.slice(1)
        : undefined;
    const body = {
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
      memo.current = { body: JSON.stringify(body), id: crypto.randomUUID() };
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
      memo.current = { body: "", id: "" };
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  const Heading = dedicated ? "h1" : "h2";
  const compact = Boolean(reviewId && !dedicated);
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
              Help shape My Impact Director.
            </Heading>
            <p>Tell us what worked and what you’d change.</p>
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
                <legend>How would you rate My Impact Director?</legend>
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
              </fieldset>
              {reviewId || from === "/shared" ? (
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
                <span className="field-heading">Your thoughts (optional)</span>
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
              {error && (
                <p role="alert" className="alert error">
                  {error}
                </p>
              )}
              <button
                disabled={busy || (!rating && !comment.trim())}
                className="feedback-send"
              >
                {busy ? "Sending…" : "Send feedback"} <Arrow diagonal />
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
      <summary>Give feedback on this review</summary>
      {form}
    </details>
  );
}
