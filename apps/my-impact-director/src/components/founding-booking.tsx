"use client";

import { useEffect, useRef, useState } from "react";
import { api, useSession } from "./session";
import "./founding-booking.css";

type Calendar =
  | { state: "unbooked"; slots: string[] }
  | { state: "confirmed"; slot: string; meet: string | null }
  | { state: "cancelled" | "requested" };

const calendar = (input: object): Promise<Calendar> =>
  api("/api/meetings/founding", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });

export function FoundingBooking({ review }: { review: string }) {
  const { user } = useSession();
  const [data, setData] = useState<Calendar>();
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const confirmation = useRef<HTMLDivElement>(null);
  const [zone, setZone] = useState("Europe/London");

  useEffect(() => {
    setZone(
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London",
    );
    let current = true;
    setBusy(true);
    void calendar({ action: "open", review })
      .then((result) => {
        if (current) setData(result);
      })
      .catch((reason: Error) => {
        if (current) setError(reason.message);
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [review, reload]);

  const fmt = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: zone }).format(
      new Date(iso),
    );
  const dayOf = (iso: string) =>
    fmt(iso, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const timeOf = (iso: string) =>
    fmt(iso, { hour: "numeric", minute: "2-digit" });
  const slots = data?.state === "unbooked" ? data.slots : [];
  const days = [...new Set(slots.map(dayOf))];
  const selectedDay = days.includes(day) ? day : days[0];
  function refresh() {
    setError("");
    setSlot("");
    setReload((old) => old + 1);
  }

  return (
    <div className="founding-calendar" id="founding-calendar">
      {!data && busy && (
        <p role="status">Checking your place and Marcus’s diary…</p>
      )}
      {data?.state === "confirmed" && (
        <div
          ref={confirmation}
          tabIndex={-1}
          role="status"
          className="founding-confirmed"
        >
          <strong>Your free review is booked.</strong>
          <p>
            {dayOf(data.slot)} at {timeOf(data.slot)} · {zone} · 30 minutes
          </p>
          <p>Look for the Google Calendar invitation sent to {user?.email}.</p>
          {data.meet && (
            <a href={data.meet} target="_blank" rel="noreferrer">
              Join on Google Meet ↗
            </a>
          )}
        </div>
      )}
      {data?.state === "cancelled" && (
        <p role="status">
          Your calendar invitation shows that this appointment was cancelled.
        </p>
      )}
      {data?.state === "requested" && (
        <p role="status">
          You’ve already requested this session. Check your email for the
          booking details.
        </p>
      )}
      {data?.state === "unbooked" && (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (!slot || busy || !slots.includes(slot)) return;
            const form = new FormData(event.currentTarget);
            setError("");
            setBusy(true);
            try {
              const next = await calendar({
                action: "book",
                review,
                slot,
                name: form.get("name"),
                shareReview: form.has("shareReview"),
                contactConsent: form.has("contactConsent"),
              });
              setData(next);
              if (next.state === "confirmed")
                requestAnimationFrame(() => confirmation.current?.focus());
            } catch (reason) {
              setError(
                reason instanceof Error
                  ? reason.message
                  : "Your booking could not be confirmed. Check the diary and try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {days.length ? (
            <>
              <label>
                Choose a day
                <select
                  value={selectedDay}
                  onChange={(event) => {
                    setDay(event.target.value);
                    setSlot("");
                  }}
                >
                  {days.map((label) => (
                    <option key={label}>{label}</option>
                  ))}
                </select>
              </label>
              <fieldset>
                <legend>Available times · {zone}</legend>
                <div className="founding-slots">
                  {slots
                    .filter((time) => dayOf(time) === selectedDay)
                    .map((time) => (
                      <button
                        key={time}
                        type="button"
                        aria-pressed={slot === time}
                        disabled={busy}
                        onClick={() => setSlot(time)}
                      >
                        {timeOf(time)}
                      </button>
                    ))}
                </div>
              </fieldset>
              {slot && (
                <div className="founding-details">
                  <p>
                    <strong>
                      {dayOf(slot)} at {timeOf(slot)}
                    </strong>{" "}
                    · 30 minutes · £0
                  </p>
                  <label>
                    Your name{" "}
                    <input
                      name="name"
                      autoComplete="name"
                      defaultValue={user?.name}
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </label>
                  <label className="founding-checkbox">
                    <input type="checkbox" name="contactConsent" required />{" "}
                    Send the calendar invitation to {user?.email}.
                  </label>
                  <label className="founding-checkbox">
                    <input type="checkbox" name="shareReview" /> Let Marcus open
                    this report’s assessment findings to prepare for our session
                    (optional).
                  </label>
                  <button className="se-book" disabled={busy} type="submit">
                    {busy
                      ? "Confirming your appointment…"
                      : "Confirm my free review"}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p>No appointments are available in this booking window.</p>
          )}
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {!busy && (error || (data?.state === "unbooked" && !days.length)) && (
        <button
          type="button"
          className="button secondary small"
          onClick={refresh}
        >
          Check availability again
        </button>
      )}
    </div>
  );
}
