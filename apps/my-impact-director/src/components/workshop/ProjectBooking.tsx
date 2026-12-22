// UK client adapted from The Ideas Shed ProjectBooking (7bbecef). See INTEGRATION.md.
"use client";
import { responseMessage } from "@/lib/customer-message";
import { CustomerError } from "@/components/customer-error";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
} from "react";
import Image from "next/image";
import type { PinkyState } from "./pinky-types";
import {
  kickoffSummary,
  bookingContext,
  savedBooking,
  type Sharing,
} from "./kickoff";
import { type Identity } from "@/lib/auth";
import {
  requiresCategoryConfirmation,
  UK_PROJECT_CATEGORIES,
  TERMS_VERSION,
  projectWeek,
  UK_ZONE,
  ukParts,
} from "./project-rules";
import {
  calendarDays,
  calendarWeeks,
  daySlots,
  meetingLabel,
  timeLabel,
} from "./booking-calendar";
import { EmbeddedPayment } from "./EmbeddedPayment";
import { Terms } from "./Terms";
import s from "./booking.module.css";

export async function apiReply(response: Response) {
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      responseMessage(data, "Please try again or email The Ideas Shed."),
    );
  return data;
}
type Kind = "paid" | "intro";
type Quote = {
  total: number;
  deposit: number;
  balance: number;
  weekly: boolean;
  capacity: number;
  discount: number;
  code: string | null;
  promoOffer?: { code: string; total: number; discount: number } | null;
  requiresOrganisation?: boolean;
  earlyStartRequired?: boolean;
};
type Receipt = {
  status: string;
  id?: string;
  sessionId?: string;
  clientSecret?: string;
  publishableKey?: string;
  organisation?: string;
  name?: string;
  email?: string;
  slot?: string;
  kind?: Kind;
  deposit?: number;
  total?: number;
  balance?: number;
  meetUrl?: string;
  balancePaid?: boolean;
  completedAt?: string;
  expiresAt?: number;
};
const displayGbpPrice = (pence: number) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(pence / 100);

export function ProjectBooking({
  user,
  scope,
  chat,
  onChat,
  onSelection,
  contactEmail,
  initialKind,
}: {
  user: Identity | null;
  scope: string;
  chat: PinkyState | null;
  onChat: () => void;
  onSelection: (when: string) => void;
  contactEmail: string;
  initialKind: Kind;
}) {
  const storageKey = "mid-shed-hold-" + scope;
  const [kind, setKind] = useState<Kind>(initialKind);
  const [step, setStep] = useState(0);
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState("");
  const [weekIndex, setWeekIndex] = useState(0);
  const [day, setDay] = useState("");
  const [name, setName] = useState(user?.name || "");
  const [customEmail, setEmail] = useState<string>();
  const email = customEmail ?? (contactEmail || user?.email || "");
  const [organisation, setOrganisation] = useState(
    user?.organisation === "Not supplied" ? "" : user?.organisation || "",
  );
  const [note, setNote] = useState("");
  const [sharing, setSharing] = useState<Sharing>("private");
  const [summary, setSummary] = useState(() => kickoffSummary(chat));
  const brief = chat?.assessment;
  const begun = !!chat?.exchanges.length;
  const project = bookingContext(chat, sharing, summary, note);
  const includePinky = project.includePinky;
  const fromPinky = sharing !== "private" && begun;
  const firstAnswer = chat?.exchanges[0]?.user;
  useEffect(() => {
    setSharing("private");
    setSummary(kickoffSummary(chat));
  }, [brief, firstAnswer]);

  const [discussionError, setDiscussionError] = useState(false);
  const [zone, setZone] = useState(UK_ZONE);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [promo, setPromo] = useState("");
  const [applied, setApplied] = useState("");
  const [terms, setTerms] = useState(false);
  const [eligibleFor, setEligibleFor] = useState("");
  const eligible = !!applied && eligibleFor === applied;
  const [early, setEarly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [waitingForMeeting, setWaitingForMeeting] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [checkout, setCheckout] = useState<Receipt | null>(null);
  const [checking, setChecking] = useState(false);
  const [referenceLabel, setReferenceLabel] = useState("");
  const reference = useRef("");
  const requestKey = useRef("");
  const panel = useRef<HTMLDivElement>(null);
  const mounted = useRef(true);
  const polling = useRef(false);
  const returnSlot = useRef("");
  const firstKind = useRef(initialKind);
  const [missedSlot, setMissedSlot] = useState(false);
  useEffect(() => {
    onSelection(
      slot && (step === 1 || step === 2) && !receipt && !checkout && !checking
        ? meetingLabel(slot)
        : "",
    );
  }, [slot, step, receipt, checkout, checking, onSelection]);

  const acceptStatus = useCallback(
    (data: Receipt) => {
      setWaitingForMeeting(
        data.status === "paid-pending-calendar" ||
          data.status === "pending" ||
          data.status === "calendar-pending",
      );
      if (data.name) setName(data.name);
      if (data.email) setEmail(data.email);
      if (data.slot) setSlot(data.slot);
      if (data.kind) setKind(data.kind);
      if (data.id) {
        reference.current = data.id;
        setReferenceLabel(data.id);
      }
      if (
        (data.status === "confirmed" && data.meetUrl) ||
        data.status === "balance-paid"
      ) {
        if (data.id)
          try {
            const historyKey = "mid-shed-visits-" + scope;
            const saved = JSON.parse(
              localStorage.getItem(historyKey) || "[]",
            ) as { id: string; expires: number }[];
            localStorage.setItem(
              historyKey,
              JSON.stringify(
                [
                  { id: data.id, expires: Date.now() + 30 * 86400000 },
                  ...saved.filter(
                    (v) => v.id !== data.id && v.expires > Date.now(),
                  ),
                ].slice(0, 8),
              ),
            );
          } catch {
            /* Confirmation is also sent by the booking service. */
          }
        setReceipt(data);
        setStep(3);
        setCheckout(null);
        setChecking(false);
        setMessage("");
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          /* Optional. */
        }
        return true;
      }
      if (data.status === "held" && data.clientSecret && data.publishableKey) {
        setCheckout(data);
        setStep(2);
        setChecking(false);
        setMessage("");
        return true;
      }
      if (["expired", "refunded", "cancelled"].includes(data.status)) {
        setCheckout(null);
        setChecking(false);
        setStep(0);
        reference.current = "";
        setReferenceLabel("");
        requestKey.current = "";
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          /* Optional. */
        }
        setMessage(
          data.status === "refunded"
            ? "That time became unavailable. A refund has been initiated; please choose another time or contact The Ideas Shed."
            : "The unpaid reservation has ended. Please choose an available time.",
        );
        setRefresh((n) => n + 1);
        return true;
      }
      setChecking(true);
      setCheckout(null);
      setStep(2);
      setMessage(
        data.status === "paid-pending-calendar"
          ? "Your payment is verified. We’re still confirming the meeting and Google Meet invitation. Don’t pay again."
          : "We’re checking your reservation. It isn’t confirmed yet. Don’t start another payment.",
      );
      return false;
    },
    [storageKey, scope],
  );

  const checkStatus = useCallback(
    async (id: string) => {
      if (polling.current) return;
      polling.current = true;
      setBusy(true);
      setChecking(true);
      try {
        for (let attempt = 0; attempt < 12 && mounted.current; attempt++) {
          const data = await fetch(
            `/api/we-build/projects/session?id=${encodeURIComponent(id)}`,
            {
              cache: "no-store",
              headers: { "x-workshop-account": scope },
              signal: AbortSignal.timeout(90000),
            },
          ).then(apiReply);
          if (!mounted.current || acceptStatus(data)) return;
          await new Promise((resolve) => setTimeout(resolve, 2500));
        }
        if (mounted.current)
          setMessage(
            "Your confirmation is still being checked. Keep this reference and retry below; do not pay again. The Ideas Shed can recover the same booking.",
          );
      } catch (error) {
        if (mounted.current)
          setMessage(
            `${(error as Error).message} Your booking is not confirmed. If payment succeeded, don’t pay again; use Check my reservation or contact The Ideas Shed.`,
          );
      } finally {
        polling.current = false;
        if (mounted.current) setBusy(false);
      }
    },
    [acceptStatus, scope],
  );

  useEffect(() => {
    mounted.current = true;

    queueMicrotask(() => {
      setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || UK_ZONE);
      const params = new URLSearchParams(location.search);
      const saved = savedBooking(storageKey);
      if (saved?.name) setName(saved.name);
      if (saved?.email) setEmail(saved.email);
      if (saved?.organisation) setOrganisation(saved.organisation);
      if (saved?.note) setNote(saved.note);

      requestKey.current = saved?.requestKey || "";
      reference.current =
        params.get("project_session") || saved?.reference || "";
      setReferenceLabel(reference.current);
      if (reference.current) {
        setStep(2);
        void checkStatus(reference.current);
      } else if (saved?.returnSlot && saved.kind === firstKind.current) {
        returnSlot.current = saved.returnSlot;
      }
    });
    return () => {
      mounted.current = false;
    };
  }, [checkStatus, storageKey]);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      setLoading(true);
      setAvailabilityError("");
    });
    void fetch(`/api/we-build/projects/availability?kind=${kind}`, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
      cache: "no-store",
    })
      .then(apiReply)
      .then((data) => {
        if (controller.signal.aborted) return;
        const times = [...new Set<string>(data.slots)].sort();
        setSlots(times);
        setWeekIndex(0);
        setDay(times[0] ? ukParts(times[0]).date : "");
        const previous = returnSlot.current;
        if (previous) {
          returnSlot.current = "";
          if (times.includes(previous)) {
            setSlot(previous);
            setStep(1);
          } else {
            setMissedSlot(true);
          }
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSlots([]);
          setAvailabilityError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, refresh]);

  const weeks = calendarWeeks(slots),
    week = weeks[weekIndex];
  const quoteSlot =
    slot || slots.find((time) => projectWeek(time) === week) || "";
  useEffect(() => {
    if (!quoteSlot || kind === "intro" || checkout || checking || receipt)
      return;
    const controller = new AbortController();
    queueMicrotask(() => setQuote(null));
    void fetch(
      `/api/we-build/projects/quote?slot=${encodeURIComponent(quoteSlot)}&promo=${encodeURIComponent(applied)}`,
      {
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(16000),
        ]),
        cache: "no-store",
      },
    )
      .then(apiReply)
      .then((data) => {
        if (!controller.signal.aborted) {
          setQuote(data);
          setMessage("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setMessage(error.message);
      });
    return () => controller.abort();
  }, [quoteSlot, kind, applied, checkout, checking, receipt, refresh]);

  useEffect(() => {
    if (step > 0) {
      panel.current?.scrollIntoView({ block: "start" });
      panel.current?.focus({ preventScroll: true });
    }
  }, [step]);
  function remember(returnSlot?: string) {
    try {
      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          name,
          email,
          organisation,
          note,
          kind,
          requestKey: requestKey.current,
          reference: reference.current,
          returnSlot,
          expires: returnSlot ? Date.now() + 30 * 60000 : undefined,
        }),
      );
    } catch {
      /* Same-browser cookie still owns the record. */
    }
  }
  const discardReturnSlot = useCallback(() => {
    setMissedSlot(false);
    returnSlot.current = "";
    if (savedBooking(storageKey)?.returnSlot) {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        /* Optional. */
      }
    }
  }, [storageKey]);
  const chooseKind = useCallback(
    (next: Kind) => {
      discardReturnSlot();
      setLoading(true);
      setSlots([]);
      setKind(next);
      setSlot("");
      setQuote(null);
      setMessage("");
      setStep(0);
      setTerms(false);
      setEarly(false);
      requestKey.current = "";
    },
    [discardReturnSlot],
  );
  useEffect(() => {
    if (!checkout && !checking && !receipt && !busy && initialKind !== kind)
      chooseKind(initialKind);
  }, [initialKind, kind, busy, checkout, checking, receipt, chooseKind]);
  function chooseTime(next: string) {
    if (missedSlot) discardReturnSlot();
    setSlot(next);
    setRefresh((value) => value + 1);
    setQuote(null);
    setMessage("");
    setStep(1);
    setTerms(false);
    setEarly(false);
    requestKey.current = "";
  }
  function introduce(event: FormEvent) {
    event.preventDefault();
    remember();
    setStep(2);
  }
  async function reserve() {
    if (busy) return;
    if (kind === "intro" && !project.note && !includePinky) {
      setDiscussionError(true);
      document.getElementById("booking-discussion")?.focus();
      return;
    }
    setBusy(true);
    setMessage("");
    requestKey.current ||= crypto.randomUUID();
    remember();
    try {
      const data = await fetch("/api/we-build/projects/book", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-workshop-account": scope,
        },
        signal: AbortSignal.timeout(90000),
        body: JSON.stringify({
          kind,
          slot,
          name,
          email,
          organisation,
          ...project,
          terms: terms ? TERMS_VERSION : undefined,
          earlyStart: early,
          promo: applied,
          eligibilityConfirmed: eligible,
          expectedTotal: quote?.total,
          requestKey: requestKey.current,
        }),
      }).then(apiReply);
      reference.current = data.id;
      setReferenceLabel(data.id);
      remember();
      if (!acceptStatus(data)) await checkStatus(data.id);
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function changeAppointment() {
    if (!reference.current || busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await fetch("/api/we-build/projects/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-workshop-account": scope,
        },
        signal: AbortSignal.timeout(90000),
        body: JSON.stringify({ id: reference.current }),
      }).then(apiReply);
      if (["cancelled", "expired"].includes(result.status)) {
        setCheckout(null);
        setChecking(false);
        setStep(0);
        reference.current = "";
        setReferenceLabel("");
        requestKey.current = "";
        setSlot("");
        remember();
        setRefresh((n) => n + 1);
      } else {
        setChecking(true);
        await checkStatus(reference.current);
      }
    } catch (error) {
      setMessage(
        `${(error as Error).message} Your original reservation is retained; don’t start a second payment.`,
      );
    } finally {
      setBusy(false);
    }
  }
  const days = week ? calendarDays(week) : [],
    times = daySlots(slots, day);
  function changeWeek(index: number) {
    setWeekIndex(index);
    const first = slots.find((s) =>
      calendarDays(weeks[index]).includes(ukParts(s).date),
    );
    setDay(first ? ukParts(first).date : "");
  }
  const needsEarly = quote?.earlyStartRequired !== false;

  const paid = kind === "paid";
  const ready =
    (project.note?.length ?? 0) <= 1000 &&
    !busy &&
    (!paid ||
      (quote &&
        quote.capacity > 0 &&
        promo.trim().toUpperCase() === applied &&
        terms &&
        (!requiresCategoryConfirmation(applied) || eligible) &&
        (!needsEarly || early)));
  function apply(code: string) {
    const next = code.trim().toUpperCase();
    setPromo(next);
    setApplied(next);
    setQuote(null);
    setEligibleFor("");
    setTerms(false);
    setEarly(false);
    setRefresh((n) => n + 1);
  }
  const dateLabel = (value: string) =>
    new Date(value + "T12:00:00Z").toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: UK_ZONE,
    });
  return (
    <div ref={panel} tabIndex={-1} className={s.panel}>
      <div className={s.track}>
        {["Time", "Details", paid ? "Payment" : "Review", "Booked"].map(
          (t, i) => (
            <span key={t} aria-current={step === i ? "step" : undefined}>
              {i + 1}. {t}
            </span>
          ),
        )}
      </div>
      {step === 0 && (
        <>
          <h3>
            {paid
              ? "Choose your 30-minute kickoff"
              : "Choose your free 10-minute chat"}
          </h3>
          {missedSlot && (
            <p role="status">
              That time is no longer available. Choose another time and we’ll
              keep your details.
            </p>
          )}
          {loading ? (
            <p role="status">Checking the team’s diary…</p>
          ) : !week ? (
            <p role="status">
              {availabilityError ? (
                <CustomerError message={availabilityError} />
              ) : (
                "There are no times available right now."
              )}{" "}
              <button onClick={() => setRefresh((n) => n + 1)}>
                Try again
              </button>{" "}
              or <a href="/contact">contact us</a>.
            </p>
          ) : (
            <>
              <div className={s.week}>
                <button
                  aria-label="Previous week"
                  disabled={!weekIndex}
                  onClick={() => changeWeek(weekIndex - 1)}
                >
                  ←
                </button>
                <b aria-live="polite">Week of {dateLabel(week)}</b>
                <button
                  aria-label="Next week"
                  disabled={weekIndex === weeks.length - 1}
                  onClick={() => changeWeek(weekIndex + 1)}
                >
                  →
                </button>
              </div>
              <div className={s.days}>
                {days.map((d) => (
                  <button
                    key={d}
                    disabled={!daySlots(slots, d).length}
                    aria-pressed={d === day}
                    onClick={() => setDay(d)}
                  >
                    {dateLabel(d)}
                  </button>
                ))}
              </div>
              <p>
                London time
                {zone !== UK_ZONE &&
                  " · Your local time will also appear before you confirm."}
              </p>
              <div className={s.times}>
                {times.map((t) => (
                  <button
                    key={t}
                    aria-label={meetingLabel(t)}
                    onClick={() => chooseTime(t)}
                  >
                    {timeLabel(t)}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
      {step === 1 && (
        <form onSubmit={introduce}>
          <h3>{meetingLabel(slot)}</h3>
          {zone !== UK_ZONE && (
            <p>{meetingLabel(slot, zone)} in your time zone</p>
          )}
          <section className={s.pinky} aria-label="Pinky and your project">
            <div className={s.welcome}>
              <Image
                src="/pinky/original.webp"
                width={53}
                height={102}
                alt=""
              />
              <div>
                <h4>
                  {brief
                    ? "Pinky’s brief is ready."
                    : begun
                      ? "We’ve picked up your idea."
                      : "Haven’t met Pinky yet?"}
                </h4>
                <p>
                  {brief
                    ? brief.title || "Your project brief"
                    : begun
                      ? "I’ve saved your answers. Shall we finish your brief?"
                      : "Tell me your idea over a cuppa. I’ll ask three questions and write a free brief for your meeting."}
                </p>
                <button
                  type="button"
                  className={s.talk}
                  onClick={() => {
                    remember(slot);
                    onChat();
                  }}
                >
                  {brief
                    ? "Review the full brief"
                    : begun
                      ? "Continue with Pinky"
                      : "Talk to Pinky"}{" "}
                  →
                </button>
              </div>
            </div>
            {begun && (
              <>
                <label>
                  {brief ? "Project summary" : "Your idea so far"}
                  <textarea
                    maxLength={1000}
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    required={sharing === "summary"}
                    aria-describedby="share-hint"
                  />
                </label>
                <label>
                  Share with The Ideas Shed
                  <select
                    value={sharing}
                    onChange={(e) => {
                      setSharing(e.target.value as Sharing);
                      setDiscussionError(false);
                    }}
                  >
                    <option value="private">Keep this private</option>
                    <option value="summary">Only this summary</option>
                    {brief && (
                      <option value="full">
                        Summary, brief and conversation
                      </option>
                    )}
                  </select>
                </label>
                <p id="share-hint">
                  {!fromPinky
                    ? "Your Pinky chat and summary stay private unless you choose to share them."
                    : includePinky
                      ? "Your summary, original brief and conversation will go to the team with your booking."
                      : "Only the summary above will be attached. Your conversation stays private."}
                </p>
              </>
            )}
            {!brief && (
              <small>
                You can return to this time after your chat. It isn’t reserved
                yet.
              </small>
            )}
          </section>
          <label>
            Your name
            <input
              required
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Email for the invitation
            <input
              required
              autoComplete="email"
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Organisation{!quote?.requiresOrganisation && " (optional)"}
            <input
              autoComplete="organization"
              required={quote?.requiresOrganisation}
              maxLength={160}
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
            />
          </label>
          {paid && (
            <label>
              Note for the team (optional)
              <textarea
                maxLength={1000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Anything else we should know?"
              />
            </label>
          )}
          {project.note && project.note.length > 1000 && (
            <CustomerError
              unexpected={false}
              message={`Shorten the summary or note by ${project.note.length - 1000} characters.`}
            />
          )}
          <div className={s.row}>
            <button
              type="button"
              onClick={() => {
                discardReturnSlot();
                setStep(0);
              }}
            >
              Change time
            </button>
            <button
              className={s.primary}
              disabled={
                (project.note?.length ?? 0) > 1000 ||
                (sharing === "summary" && !summary.trim())
              }
            >
              Review booking →
            </button>
          </div>
        </form>
      )}
      {step === 2 &&
        (checking ? (
          <>
            <h3>Checking your reservation…</h3>
            <button
              disabled={busy}
              onClick={() => checkStatus(reference.current)}
            >
              Check my reservation
            </button>
          </>
        ) : checkout?.clientSecret && checkout.publishableKey ? (
          <>
            <h3>Secure your kickoff</h3>
            {checkout.deposit !== undefined && (
              <p>
                {displayGbpPrice(checkout.deposit)} now, included in the agreed
                total. Payment confirms your slot once Google Calendar accepts
                it.
              </p>
            )}
            <p>
              {meetingLabel(slot)} · {name}
            </p>
            <button disabled={busy} onClick={changeAppointment}>
              Change appointment
            </button>
            <EmbeddedPayment
              clientSecret={checkout.clientSecret}
              publishableKey={checkout.publishableKey}
              onComplete={() => {
                setCheckout(null);
                void checkStatus(reference.current);
              }}
            />
          </>
        ) : (
          <>
            <h3>{meetingLabel(slot)}</h3>
            <p>
              {name} · {email}{" "}
              <button disabled={busy} onClick={() => setStep(1)}>
                Edit details
              </button>
            </p>
            {note.trim() && paid && (
              <p>
                <strong>Note for the team</strong>
                <br />
                {note}
              </p>
            )}
            {begun && (
              <div className={s.chosen}>
                <strong>
                  {includePinky
                    ? "Sharing your full Pinky brief and conversation"
                    : fromPinky
                      ? "Sharing your summary only"
                      : "Your Pinky conversation and summary are private"}
                </strong>
                {fromPinky && <p>{summary}</p>}
                <button
                  type="button"
                  className={s.talk}
                  disabled={busy}
                  onClick={() => setStep(1)}
                >
                  Change sharing
                </button>
              </div>
            )}
            {paid ? (
              <fieldset disabled={busy}>
                <p>
                  {user
                    ? "Your booking and anything you share will appear in My Progress."
                    : "Guest booking · Reopen in this browser for up to 30 days. Keep the confirmation email."}
                </p>
                <label>
                  Project rate
                  <select
                    value={
                      UK_PROJECT_CATEGORIES.some((c) => c.code === applied)
                        ? applied
                        : ""
                    }
                    onChange={(e) => apply(e.target.value)}
                  >
                    <option value="">Standard or invitation</option>
                    {UK_PROJECT_CATEGORIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label} · £250
                      </option>
                    ))}
                  </select>
                </label>
                <details>
                  <summary>Have a code or personal invitation?</summary>
                  <div className={s.row}>
                    <input
                      aria-label="Promotional code"
                      value={promo}
                      maxLength={40}
                      onChange={(e) => setPromo(e.target.value.toUpperCase())}
                    />
                    <button onClick={() => apply(promo)}>Apply</button>
                    <button onClick={() => apply("")}>Clear</button>
                  </div>
                  Only one code applies.
                </details>
                {promo.trim().toUpperCase() !== applied && (
                  <p>Apply or clear your code before continuing.</p>
                )}
                {quote ? (
                  <div className={s.price} aria-live="polite">
                    <span>
                      Agreed total <b>{displayGbpPrice(quote.total)}</b>
                    </span>
                    <span>
                      Deposit today <b>{displayGbpPrice(quote.deposit)}</b>
                    </span>
                    <span>
                      When happy <b>{displayGbpPrice(quote.balance)}</b>
                    </span>
                  </div>
                ) : (
                  !message && <p role="status">Checking your price…</p>
                )}
                {quote && quote.capacity <= 0 && (
                  <p>
                    That week has filled up.{" "}
                    <button onClick={() => setStep(0)}>
                      Pick another time
                    </button>
                  </p>
                )}
                {requiresCategoryConfirmation(applied) && (
                  <label className={s.consent}>
                    <input
                      type="checkbox"
                      checked={eligible}
                      onChange={(e) =>
                        setEligibleFor(e.target.checked ? applied : "")
                      }
                    />
                    I confirm that my project qualifies for the selected
                    category discount.
                  </label>
                )}
                <details>
                  <summary>Read the project and cancellation terms</summary>
                  <Terms />
                </details>
                <label className={s.consent}>
                  <input
                    type="checkbox"
                    checked={terms}
                    onChange={(e) => setTerms(e.target.checked)}
                  />
                  I accept The Ideas Shed’s project and cancellation terms. We
                  agree the scope together, with two revision rounds included.
                </label>
                {needsEarly && (
                  <label className={s.consent}>
                    <input
                      type="checkbox"
                      checked={early}
                      onChange={(e) => setEarly(e.target.checked)}
                    />
                    I request a start within 14 days. If I cancel after work
                    starts, I may owe a proportionate amount. I acknowledge
                    cancellation rights end once the service is fully performed.
                  </label>
                )}
              </fieldset>
            ) : (
              <label>
                {fromPinky
                  ? "Anything else to discuss? (optional)"
                  : "What would you like to discuss?"}
                <textarea
                  id="booking-discussion"
                  maxLength={1000}
                  value={note}
                  onChange={(e) => {
                    setNote(e.target.value);
                    setDiscussionError(false);
                  }}
                />
                {discussionError && (
                  <CustomerError
                    unexpected={false}
                    message="Add a short note or share your brief."
                  />
                )}
              </label>
            )}
            {!paid && (project.note?.length ?? 0) > 1000 && (
              <CustomerError
                unexpected={false}
                message="Shorten your summary and note to 1,000 characters in total."
              />
            )}
            <button className={s.primary} disabled={!ready} onClick={reserve}>
              {busy
                ? "Reserving…"
                : paid
                  ? quote
                    ? "Continue to " +
                      displayGbpPrice(quote.deposit) +
                      " payment →"
                    : "Continue to payment"
                  : "Book my free introduction →"}
            </button>
          </>
        ))}
      {receipt && (
        <div role="status">
          <h3>
            {receipt.status === "balance-paid"
              ? "Balance paid."
              : "You’re booked."}
          </h3>
          {receipt.slot && (
            <p>
              {meetingLabel(receipt.slot, zone)} · {receipt.email}
            </p>
          )}
          {receipt.kind === "paid" && receipt.deposit !== undefined && (
            <p>
              {displayGbpPrice(receipt.deposit)} deposit paid ·{" "}
              {receipt.balancePaid || receipt.status === "balance-paid"
                ? "Balance paid"
                : receipt.balance !== undefined
                  ? displayGbpPrice(receipt.balance) + " agreed balance"
                  : "Check your confirmation for the balance"}
              .
            </p>
          )}
          {receipt.meetUrl && (
            <a
              className={s.primary}
              target="_blank"
              rel="noopener noreferrer"
              href={receipt.meetUrl}
            >
              Open Google Meet →
            </a>
          )}
          <p>
            {user ? (
              <a href="/reviews#ai-journey">Go to My Progress →</a>
            ) : (
              <a
                href={
                  "/bespoke-solutions?project_session=" +
                  receipt.id +
                  "#project-booking"
                }
              >
                Reopen this booking in this browser →
              </a>
            )}
          </p>
        </div>
      )}
      {message && busy && waitingForMeeting ? (
        <p role="status">{message}</p>
      ) : (
        message && (
          <CustomerError message={message} unexpected={checking || undefined}>
            {user && <a href="/reviews#ai-journey">Check My Progress →</a>}
          </CustomerError>
        )
      )}
      {message && !quote && !checking && !checkout && paid && slot && (
        <button
          onClick={() => {
            setMessage("");
            setRefresh((n) => n + 1);
          }}
        >
          Check price again
        </button>
      )}
      {referenceLabel && <small>Reservation reference {referenceLabel}</small>}
    </div>
  );
}
