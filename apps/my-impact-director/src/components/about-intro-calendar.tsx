"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "./session";
type Receipt = {
  state: "confirmed" | "cancelled" | "unavailable";
  slot?: string;
  meet?: string | null;
};
const endpoint = "/api/about/introduction";
const send = (body: object) =>
  api(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const storage = "mid-about-chat";
function remember(value: string) {
  try {
    sessionStorage.setItem(storage, value);
  } catch {
    /* Private links also work without storage. */
  }
}
function localToken() {
  try {
    return sessionStorage.getItem(storage) || "";
  } catch {
    return "";
  }
}
export function AboutIntroCalendar({
  acceptBookings,
}: {
  acceptBookings: boolean;
}) {
  const [token, setToken] = useState(""),
    [receipt, setReceipt] = useState<Receipt>(),
    [slots, setSlots] = useState<string[]>([]),
    [ready, setReady] = useState(false),
    [reload, setReload] = useState(0);
  const [page, setPage] = useState(0),
    [chosenDay, setDay] = useState(""),
    [slot, setSlot] = useState(""),
    [zone, setZone] = useState("UTC");
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [ticket, setTicket] = useState(""),
    [code, setCode] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [loadingError, setLoadingError] = useState(""),
    [changing, change] = useState(false),
    [cancelPrompt, askCancel] = useState(false);
  useEffect(() => {
    let on = true;
    const match = location.hash.match(/^#chat-([a-f0-9]{64})$/);
    const saved = match?.[1] || localToken();
    const fresh = () =>
      Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join("");
    const active = /^[a-f0-9]{64}$/.test(saved) ? saved : fresh();
    setToken(active);
    if (match) {
      remember(active);
      history.replaceState(null, "", "#intro-chat");
      document.getElementById("intro-chat")?.scrollIntoView();
    }
    if (saved)
      send({ operation: "status", token: active })
        .then((r: Receipt) => {
          if (on && r.state !== "unavailable") setReceipt(r);
        })
        .catch(() => {
          if (on)
            setError(
              "Couldn’t retrieve your appointment. Reopen the private invitation link to retry.",
            );
        });
    setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
    return () => {
      on = false;
    };
  }, []);
  useEffect(() => {
    let on = true;
    setReady(false);
    setLoadingError("");
    api(endpoint)
      .then((r) => {
        if (on) {
          setSlots(r.slots);
          setReady(true);
        }
      })
      .catch(() => {
        if (on)
          setLoadingError(
            "We couldn’t check Marcus’s diary. Try again or use the email link above.",
          );
      });
    return () => {
      on = false;
    };
  }, [reload]);
  const format = (s: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: zone, ...opts }).format(
      new Date(s),
    );
  const grouped = useMemo(() => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const result = new Map<string, string[]>();
    for (const s of slots) {
      const day = formatter.format(new Date(s));
      if (!result.has(day)) result.set(day, []);
      result.get(day)!.push(s);
    }
    return result;
  }, [slots, zone]);
  const days = [...grouped.keys()],
    current = days.includes(chosenDay) ? chosenDay : days[page * 5];
  const [expandedDay, setExpandedDay] = useState("");
  const daySlots = grouped.get(current) || [];
  const showAllTimes = expandedDay === current;
  const visibleSlots = showAllTimes ? daySlots : daySlots.slice(0, 6);
  const label = (s: string) =>
    format(s, {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });
  function select(s: string) {
    setSlot(s);
    if (!s) setExpandedDay("");
    setError("");
    setTicket("");
    setCode("");
  }
  function reset() {
    setReceipt(undefined);
    change(false);
    askCancel(false);
    setName("");
    setEmail("");
    select("");
    const n = Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
      v.toString(16).padStart(2, "0"),
    ).join("");
    remember(n);
    setToken(n);
    setReload((x) => x + 1);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!acceptBookings && !changing && !cancelPrompt) return;
    setBusy(true);
    setError("");
    try {
      if (cancelPrompt) {
        const r = await send({ operation: "cancel", token });
        setReceipt(r);
        askCancel(false);
        change(false);
        setReload((x) => x + 1);
      } else if (changing) {
        const r = await send({
          operation: "move",
          token,
          slot,
          from: receipt?.slot,
        });
        setReceipt(r);
        change(false);
        select("");
        setReload((x) => x + 1);
      } else if (!ticket) {
        const r = await send({ operation: "verify", name, email, slot, token });
        setTicket(r.ticket);
        setCode("");
      } else {
        remember(token);
        const r = await send({
          operation: "create",
          name,
          email,
          slot,
          token,
          ticket,
          code,
        });
        setReceipt(r);
        setTicket("");
        setReload((x) => x + 1);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setReload((x) => x + 1);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="intro-picker">
      {receipt?.state === "confirmed" && (
        <div className="intro-receipt">
          <h3>Your chat is confirmed.</h3>
          {receipt.slot && <p>{label(receipt.slot)}</p>}
          <p>
            Your Google Calendar invitation includes your private link to manage
            this appointment.
          </p>
          {receipt.meet && (
            <p>
              <a href={receipt.meet}>Join Google Meet ↗</a>
            </p>
          )}
          {!changing && !cancelPrompt && (
            <div className="intro-actions">
              <button
                onClick={() => {
                  change(true);
                  setError("");
                  select("");
                }}
              >
                Change time
              </button>
              <button
                onClick={() => {
                  askCancel(true);
                  setError("");
                }}
              >
                Cancel appointment
              </button>
            </div>
          )}
        </div>
      )}
      {receipt && receipt.state !== "confirmed" ? (
        <div role="status">
          <h3>
            {receipt.state === "cancelled"
              ? "Appointment cancelled."
              : "Appointment unavailable."}
          </h3>
          <button onClick={reset}>Choose a new appointment</button>
        </div>
      ) : cancelPrompt ? (
        <form onSubmit={submit}>
          <p>Cancel this ten-minute chat with Marcus?</p>
          <button disabled={busy}>Confirm cancellation</button>{" "}
          <button
            type="button"
            disabled={busy}
            onClick={() => askCancel(false)}
          >
            Keep appointment
          </button>
        </form>
      ) : (
        (!receipt || changing) && (
          <form onSubmit={submit}>
            <h3>
              {changing
                ? "Choose a new time"
                : acceptBookings
                  ? "Choose a time"
                  : "Check Marcus’s availability"}
            </h3>
            <p className="intro-zone">
              Times shown in {zone.replaceAll("_", " ")}.{" "}
              {!acceptBookings &&
                !changing &&
                "Choose a time to ask Marcus by email. He’ll confirm it with you."}
            </p>
            {loadingError ? (
              <p role="status">
                {loadingError}{" "}
                <button type="button" onClick={() => setReload((x) => x + 1)}>
                  Retry
                </button>
              </p>
            ) : !ready ? (
              <p role="status">Checking Marcus’s diary…</p>
            ) : !days.length ? (
              <p>
                No available times in the current booking window. Email Marcus
                to get in touch.
              </p>
            ) : (
              <>
                <div className="intro-days" aria-label="Available dates">
                  <button
                    type="button"
                    aria-label="Previous dates"
                    disabled={page === 0 || busy || !!ticket}
                    onClick={() => {
                      setPage(page - 1);
                      setDay(days[(page - 1) * 5]);
                      select("");
                    }}
                  >
                    ←
                  </button>
                  {days.slice(page * 5, page * 5 + 5).map((d) => {
                    const s = grouped.get(d)![0];
                    return (
                      <button
                        type="button"
                        key={d}
                        aria-pressed={current === d}
                        disabled={busy || !!ticket}
                        onClick={() => {
                          setDay(d);
                          select("");
                        }}
                      >
                        {format(s, { weekday: "short" })}
                        <strong>{format(s, { day: "numeric" })}</strong>
                        {format(s, { month: "short" })}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-label="Next dates"
                    disabled={(page + 1) * 5 >= days.length || busy || !!ticket}
                    onClick={() => {
                      setPage(page + 1);
                      setDay(days[(page + 1) * 5]);
                      select("");
                    }}
                  >
                    →
                  </button>
                </div>
                <div className="intro-times" aria-label="Available times">
                  {visibleSlots.map((s) => (
                    <button
                      type="button"
                      key={s}
                      disabled={busy || !!ticket}
                      aria-pressed={s === slot}
                      onClick={() => select(s)}
                    >
                      {format(s, { hour: "2-digit", minute: "2-digit" })}
                    </button>
                  ))}
                </div>
                {daySlots.length > 6 && (
                  <button
                    type="button"
                    className="intro-expand"
                    aria-expanded={showAllTimes}
                    disabled={busy || !!ticket}
                    onClick={() => setExpandedDay(showAllTimes ? "" : current)}
                  >
                    {showAllTimes
                      ? "Show fewer times"
                      : "Show all " + daySlots.length + " times"}
                  </button>
                )}
              </>
            )}
            {slot && (
              <>
                <p className="intro-selected">{label(slot)} · 10 minutes</p>
                {changing ? (
                  <button className="intro-submit" disabled={busy}>
                    Confirm new time
                  </button>
                ) : !acceptBookings ? (
                  <a
                    className="intro-email"
                    href={
                      "mailto:marcus@mysocialimpact.org?" +
                      new URLSearchParams({
                        subject: "Ten-minute introductory chat",
                        body:
                          "Hi Marcus, could we arrange a ten-minute chat on " +
                          label(slot) +
                          " (" +
                          zone +
                          ")? ",
                      })
                        .toString()
                        .replaceAll("+", "%20")
                    }
                  >
                    Email Marcus about this time ↗
                  </a>
                ) : ticket ? (
                  <>
                    <p>
                      We sent a six-digit code to <strong>{email}</strong>. Your
                      time is confirmed when you enter it below.
                    </p>
                    <label>
                      Booking code
                      <input
                        required
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                      />
                    </label>
                    <button className="intro-submit" disabled={busy}>
                      Confirm appointment
                    </button>{" "}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setTicket("");
                        setCode("");
                      }}
                    >
                      Change details or resend
                    </button>
                  </>
                ) : (
                  <>
                    <label>
                      Your name
                      <input
                        required
                        maxLength={100}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </label>
                    <label>
                      Your email
                      <input
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </label>
                    <button className="intro-submit" disabled={!token || busy}>
                      Send booking code
                    </button>
                  </>
                )}
              </>
            )}
            {changing && (
              <button
                type="button"
                disabled={busy}
                onClick={() => change(false)}
              >
                Keep current time
              </button>
            )}
          </form>
        )
      )}
      {busy && <p role="status">Checking your request…</p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
