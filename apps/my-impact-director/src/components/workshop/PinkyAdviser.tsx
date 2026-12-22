// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
"use client";
import { CustomerError } from "@/components/customer-error";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  PINKY_MESSAGE_LIMIT,
  PINKY_SKIP_REPLY,
  type PinkyState,
} from "./pinky-types";
import { PinkyHandoff } from "./PinkyHandoff";
import { PinkyVoiceInput } from "./PinkyVoiceInput";
import styles from "./pinky-adviser.module.css";

const endpoint = "/api/we-build/pinky/conversation";
type Phase =
  "loading" | "ready" | "sending" | "clearing" | "cleared" | "unavailable";
type Assessment = NonNullable<PinkyState["assessment"]>;

class ConversationError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryNewTurn = false,
  ) {
    super(message);
  }
}

async function requestState(
  method: "GET" | "POST" | "DELETE",
  signal: AbortSignal,
  body?: object,
): Promise<PinkyState> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal.addEventListener("abort", stop, { once: true });
  const timeout = window.setTimeout(stop, 90000);
  try {
    const response = await fetch(endpoint, {
      method,
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(result?.exchanges)) {
      throw new ConversationError(
        typeof result?.error === "string"
          ? result.error
          : "Pinky couldn’t reach the workshop. Please try again.",
        result?.status ?? response.status,
        result?.retryNewTurn === true,
      );
    }
    return result;
  } catch (cause) {
    if (controller.signal.aborted && !signal.aborted)
      throw new Error(
        "The workshop is taking longer than expected. Please try again.",
      );
    if (cause instanceof TypeError)
      throw new Error(
        "The connection was interrupted. Check your connection and try again.",
      );
    throw cause;
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener("abort", stop);
  }
}

function Brief({
  assessment: a,
  intro,
}: {
  assessment: Assessment;
  intro?: string;
}) {
  return (
    <article className={styles.reveal} aria-labelledby="pinky-brief-title">
      <header className={styles.revealHead}>
        <div>
          <p className={styles.kicker}>YOUR PROJECT BRIEF</p>
          <h3 id="pinky-brief-title" tabIndex={-1}>
            {a.title || "What we could build for you in a day"}
          </h3>
          <p className={styles.revealIntro}>{intro || a.idea}</p>
        </div>
        <Image
          src="/pinky/original.webp"
          width={108}
          height={208}
          alt="Pinky raising his teacup"
        />
      </header>
      <div className={styles.outcomes}>
        <section>
          <h4>On the first day</h4>
          <ul>
            {a.deliverables.map((item, i) => (
              <li key={i}>
                <span aria-hidden="true">✓</span>
                {item}
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.teatime}>
          <h4>By teatime…</h4>
          <p>{a.expectedOutcome}</p>
        </section>
      </div>
      <div className={styles.further}>
        <h4>Want to take it further?</h4>
        <p>{a.longer.join(" ")}</p>
      </div>
      <details className={styles.details}>
        <summary>See the full project details</summary>
        <h4>Your idea</h4>
        <p>{a.idea}</p>
        <h4>What we’d need from you</h4>
        <ul>
          {a.needs.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {Boolean(a.questions?.length) && (
          <>
            <h4>Questions to discuss with our team</h4>
            <ul>
              {a.questions?.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {a.examples.length > 0 && (
          <>
            <h4>Related work from the Shed</h4>
            <ul>
              {a.examples.map((e) => (
                <li key={e.href}>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={new URL(e.href, "https://www.theideasshed.com").href}
                  >
                    {e.label}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
        <p>
          This is Pinky’s initial AI-assisted proposal. We’ll agree the scope
          with you and quote separately for further development.
        </p>
      </details>
    </article>
  );
}

export function PinkyAdviser({
  initialTopic,
  book,
  defaultEmail,
  onSharedEmail,
  resumed,
  onConversation,
  returnToBooking,
}: {
  initialTopic: string;
  book: (kind: "paid" | "intro") => void;
  defaultEmail: string;
  onSharedEmail: (email: string) => void;
  resumed: PinkyState | null;
  onConversation: (chat: PinkyState | null) => void;
  returnToBooking?: string;
}) {
  const [state, setState] = useState<PinkyState | null>(resumed);
  const restored = useRef(!!resumed);
  const [phase, setPhase] = useState<Phase>(resumed ? "ready" : "loading");
  const [draft, setDraft] = useState("");
  const [inputMode, setInputMode] = useState<"text" | "voice">("text");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [error, setError] = useState("");
  const [update, setUpdate] = useState("");
  const [confirmClear, setConfirmClear] = useState(
    () =>
      !!resumed?.exchanges.length &&
      typeof window !== "undefined" &&
      new URLSearchParams(location.search).get("from") === "new",
  );
  const textarea = useRef<HTMLTextAreaElement>(null);
  const pending = useRef<AbortController | null>(null);
  const lastRequest = useRef<{
    message: string;
    turnId: string;
    inputMode: "text" | "voice";
  } | null>(null);
  const history = useRef<HTMLOListElement>(null);
  const replyFocus = useRef(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    onConversation(state);
  }, [state, onConversation]);
  useEffect(() => {
    if (restored.current && reload === 0) return () => pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    requestState("GET", controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setState(result);
          if (initialTopic && result.exchanges.length === 0) {
            setDraft((current) => current || initialTopic);
          }
          setPhase("ready");
          setError("");
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Please try opening the conversation again.",
          );
          setPhase("unavailable");
        }
      })
      .finally(() => {
        if (pending.current === controller) pending.current = null;
      });
    return () => {
      pending.current?.abort();
      controller.abort();
    };
  }, [reload, initialTopic]);

  useEffect(() => {
    if (history.current && !state?.assessment)
      history.current.scrollTop = history.current.scrollHeight;
    if (!replyFocus.current) return;
    replyFocus.current = false;
    if (state?.assessment) {
      const heading = document.getElementById("pinky-brief-title");
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: "start" });
    } else {
      history.current?.focus({ preventScroll: true });
      document
        .querySelector("#pinky [data-countdown]")
        ?.scrollIntoView({ block: "start" });
    }
  }, [state, phase]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const skip =
      (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
      "skip";
    const message = skip ? PINKY_SKIP_REPLY : draft.trim();
    const mode = skip ? "text" : inputMode;
    if (
      !message ||
      draft.length > PINKY_MESSAGE_LIMIT ||
      phase !== "ready" ||
      voiceBusy ||
      pending.current ||
      !state?.remaining ||
      state.assessment
    )
      return;
    const body =
      lastRequest.current?.message === message &&
      lastRequest.current.inputMode === mode
        ? lastRequest.current
        : {
            message,
            inputMode: mode,
            turnId: crypto.randomUUID(),
            expectedExchangeCount: state.exchanges.length,
          };
    if (skip) {
      setDraft(message);
      setInputMode("text");
    }
    lastRequest.current = body;
    const controller = new AbortController();
    pending.current = controller;
    let nextPhase: Phase = "ready";
    setPhase("sending");
    setError("");
    setUpdate("");
    try {
      const result = await requestState("POST", controller.signal, body);
      if (controller.signal.aborted) return;
      replyFocus.current = true;
      setDraft("");
      setInputMode("text");
      setState(result);
      lastRequest.current = null;
      setUpdate(
        result.assessment
          ? "Three questions complete. Your brief is ready."
          : "Pinky has replied.",
      );
    } catch (cause) {
      if (!controller.signal.aborted) {
        if (
          cause instanceof ConversationError &&
          (cause.retryNewTurn || cause.status === 422)
        )
          lastRequest.current = null;
        if (cause instanceof ConversationError && cause.status === 410) {
          lastRequest.current = null;
          setState(null);
          nextPhase = "unavailable";
        }

        setError(
          cause instanceof Error
            ? cause.message
            : "Your reply couldn’t be confirmed. Please try sending it again.",
        );
      }
    } finally {
      if (pending.current === controller) pending.current = null;
      if (!controller.signal.aborted) setPhase(nextPhase);
    }
  }

  async function clearConversation() {
    if (phase !== "ready" || pending.current || voiceBusy) return;
    const controller = new AbortController();
    pending.current = controller;
    let nextPhase: Phase = "ready";
    setPhase("clearing");
    setError("");
    try {
      const result = await requestState("DELETE", controller.signal);
      if (controller.signal.aborted) return;
      setState(result);
      setDraft("");
      setInputMode("text");
      onSharedEmail("");
      setConfirmClear(false);
      lastRequest.current = null;
      setUpdate("Conversation cleared.");
      nextPhase = "cleared";
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "The conversation could not be cleared. Please try again.",
        );
    } finally {
      if (pending.current === controller) pending.current = null;
      if (!controller.signal.aborted) setPhase(nextPhase);
    }
  }

  const privacyNote = (
    <>
      Pinky at The Ideas Shed uses OpenAI to process the text you send or audio
      you choose to transcribe. Leave out passwords, personal records and
      confidential customer details.{" "}
      <a href="#workshop-privacy">Privacy details</a>
    </>
  );
  const hasHistory = Boolean(state?.exchanges.length);
  const showForm =
    phase !== "cleared" && !state?.assessment && (state?.remaining ?? 1) > 0;
  const disabled = phase !== "ready" || confirmClear;
  const announcement =
    phase === "loading"
      ? "Opening your conversation…"
      : phase === "sending"
        ? state?.remaining === 1
          ? "Pinky is considering your last reply…"
          : "Pinky is thinking about your idea…"
        : phase === "clearing"
          ? "Clearing your conversation…"
          : update;
  const remaining = Math.min(state?.remaining ?? 3, 3);

  return (
    <section
      id="pinky"
      className={styles.adviser}
      aria-labelledby="pinky-chat-title"
    >
      <div className={styles.workshop}>
        <header className={styles.intro}>
          <Image src="/pinky/original.webp" width={72} height={139} alt="" />
          <div>
            <h2 id="pinky-chat-title" tabIndex={-1}>
              {state?.assessment ? "Your brief with Pinky." : "Talk to Pinky."}
            </h2>
            <p>
              {state?.assessment
                ? "I’ve written it all up. Have a look before we let the nerds downstairs in on it."
                : hasHistory
                  ? "I’ve got your notes here. Let’s get the details right before the tea goes cold."
                  : "Right then, tea’s poured. What’s causing a bit of a faff? I’ll ask three questions and draft a brief for the nerds downstairs."}
            </p>
            {returnToBooking && (
              <a href="#project-booking">
                Back to your booking · {returnToBooking} ↓
              </a>
            )}
          </div>
        </header>
        {phase !== "cleared" && !state?.assessment && (
          <div className={styles.countdown} data-countdown>
            <div aria-hidden="true" className={styles.steps}>
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  data-step={
                    (state?.remaining ?? 4) === 4 || n > 4 - remaining
                      ? "next"
                      : n < 4 - remaining
                        ? "done"
                        : "current"
                  }
                >
                  {n}
                </span>
              ))}
              <b>→ Your brief</b>
            </div>
            <strong aria-live="polite">
              {remaining === 0
                ? "Three questions complete"
                : (state?.remaining ?? 4) < 4
                  ? `Question ${4 - remaining} of 3`
                  : "First, tell me your idea"}
            </strong>
          </div>
        )}
        {hasHistory && (
          <ol
            ref={history}
            tabIndex={0}
            aria-label="Your conversation with Pinky"
            className={styles.history}
          >
            {state?.exchanges.map((exchange, i) => (
              <li key={i}>
                <div>
                  <strong>You</strong>
                  <p>{exchange.user}</p>
                </div>
                {exchange.assistant && (
                  <div className={styles.pinkyReply}>
                    <div className={styles.speaker}>
                      <Image
                        src="/pinky/original.webp"
                        alt=""
                        width={38}
                        height={38}
                      />
                      <strong>Pinky</strong>
                    </div>
                    <p>{exchange.assistant}</p>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}

        {showForm && phase === "ready" && (
          <form className={styles.form} onSubmit={send}>
            <label htmlFor="pinky-idea">
              {hasHistory
                ? "Your reply to Pinky"
                : "What would you like to build?"}
            </label>
            {hasHistory ? (
              <details id="pinky-privacy" className={styles.hint}>
                <summary>How Pinky uses your words</summary>
                <p>{privacyNote}</p>
              </details>
            ) : (
              <p id="pinky-privacy" className={styles.hint}>
                {privacyNote}
              </p>
            )}
            <textarea
              id="pinky-idea"
              ref={textarea}
              rows={3}
              value={draft}
              readOnly={confirmClear}
              aria-describedby="pinky-privacy pinky-length"
              placeholder={
                hasHistory
                  ? "Tell Pinky a little more…"
                  : "For example, we need to gather feedback from people after our workshops…"
              }
              onChange={(event) => {
                setDraft(event.target.value);
                if (!event.target.value) setInputMode("text");
              }}
            />
            <p id="pinky-length" className={styles.length}>
              {draft.length.toLocaleString("en-GB")} /{" "}
              {PINKY_MESSAGE_LIMIT.toLocaleString("en-GB")} characters
            </p>
            <div className={styles.tools}>
              <PinkyVoiceInput
                key={state?.exchanges.length ?? 0}
                disabled={disabled}
                hasDraft={Boolean(draft)}
                remainingMs={state?.dictationRemainingMs ?? 900_000}
                onAllowanceChange={(dictationRemainingMs) =>
                  setState(
                    (current) =>
                      current && { ...current, dictationRemainingMs },
                  )
                }
                onRecordingChange={setVoiceBusy}
                onTranscript={(text) => {
                  setDraft((current) => {
                    return current
                      ? current + (current.endsWith("\n") ? "" : "\n") + text
                      : text;
                  });
                  setInputMode("voice");
                  requestAnimationFrame(() =>
                    textarea.current?.focus({ preventScroll: true }),
                  );
                }}
              />
              {draft.length > PINKY_MESSAGE_LIMIT && (
                <p className={styles.error}>
                  Shorten your message to{" "}
                  {PINKY_MESSAGE_LIMIT.toLocaleString("en-GB")} characters
                  before sending.
                </p>
              )}
              <button
                className={styles.primary}
                type="submit"
                disabled={
                  disabled ||
                  voiceBusy ||
                  !draft.trim() ||
                  draft.length > PINKY_MESSAGE_LIMIT
                }
              >
                {error ? "Retry my message" : "Send to Pinky"}
              </button>
            </div>
            {state && state.remaining < 4 && (
              <button
                type="submit"
                value="skip"
                className={styles.skip}
                disabled={disabled || voiceBusy || Boolean(draft.trim())}
              >
                Skip this question
              </button>
            )}
          </form>
        )}

        {phase === "sending" && (
          <div className={styles.sentDraft}>
            <strong>You</strong>
            <p>{draft.trim()}</p>
          </div>
        )}
        <p
          className={
            phase === "sending" ? styles.thinkingStatus : styles.status
          }
          role="status"
          aria-live="polite"
        >
          {announcement}
        </p>
        {error && (
          <div className={styles.error}>
            <CustomerError message={error} />
            {phase === "unavailable" && (
              <button
                type="button"
                onClick={() => {
                  setPhase("loading");
                  setError("");
                  setReload((current) => current + 1);
                }}
              >
                Try opening Pinky again
              </button>
            )}
            <a href="/contact">Talk to our team</a>
          </div>
        )}

        {phase === "cleared" && (
          <button
            type="button"
            className={styles.primary}
            onClick={() => {
              setPhase("loading");
              setUpdate("");
              setReload((current) => current + 1);
            }}
          >
            Start a fresh conversation
          </button>
        )}
        {state && !state.remaining && !state.assessment && (
          <p>
            Your conversation has ended.{" "}
            <a href="/contact">Talk to the team about your idea.</a>
          </p>
        )}
        {state?.assessment && (
          <>
            <Brief
              assessment={state.assessment}
              intro={state.exchanges.at(-1)?.assistant}
            />
            <PinkyHandoff
              returnToBooking={returnToBooking}
              book={book}
              defaultEmail={defaultEmail}
              onSharedEmail={onSharedEmail}
            />
          </>
        )}
        <div className={styles.session}>
          <p>
            You can return to this conversation in this browser for up to 24
            hours. You decide whether to share a brief with the team.
          </p>
          {hasHistory && !confirmClear && (
            <button
              type="button"
              disabled={disabled || voiceBusy}
              onClick={() => setConfirmClear(true)}
            >
              Clear this conversation
            </button>
          )}
          {confirmClear && (
            <div
              className={styles.confirm}
              ref={(el) => {
                if (el) el.scrollIntoView({ block: "center" });
              }}
            >
              <p>
                Clear this conversation and its assessment from this session?
                Copies you’ve already shared stay with their recipients.
              </p>
              <button
                type="button"
                disabled={phase === "clearing"}
                onClick={clearConversation}
              >
                Yes, clear conversation
              </button>
              <button
                type="button"
                disabled={phase === "clearing"}
                onClick={() => setConfirmClear(false)}
              >
                Keep conversation
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
