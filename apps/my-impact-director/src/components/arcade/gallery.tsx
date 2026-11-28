"use client";

import { useEffect, useRef, useState } from "react";
import { criteria, currentGame, type Slot, type Scores } from "@/lib/arcade";
import styles from "./arcade.module.css";

const protocol = "mid.arcade.v1";
type Progress = { played: boolean; scores: Scores | null };
const initial: Progress = { played: false, scores: null };

export function Gallery({ slots }: { slots: Slot[] }) {
  const [active, setActive] = useState<Slot | null>(null);
  useEffect(() => {
    const stop = () => setActive(null);
    const visibility = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  return (
    <div className={styles.grid}>
      {slots.map((slot) => (
        <Cabinet
          key={slot}
          slot={slot}
          active={active === slot}
          activate={() => setActive(slot)}
          stop={() =>
            setActive((current) => (current === slot ? null : current))
          }
          isolate={() =>
            setActive((current) => (current === slot ? slot : null))
          }
        />
      ))}
    </div>
  );
}

function Cabinet({
  slot,
  active,
  activate,
  stop,
  isolate,
}: {
  slot: Slot;
  active: boolean;
  activate: () => void;
  stop: () => void;
  isolate: () => void;
}) {
  const game = currentGame(slot);
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const expand = useRef<HTMLButtonElement>(null);
  const checkpoint = useRef<unknown>(null);
  const seenPlay = useRef(false);
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [creator, setCreator] = useState("");
  const [draft, setDraft] = useState<Partial<Scores>>({});
  const [loaded, setLoaded] = useState(false);
  const origin = game && new URL(game.url).origin;
  const stopRef = useRef(stop);
  stopRef.current = stop;

  async function request(action: string, scores?: Partial<Scores>) {
    const response = await fetch("/api/arcade", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, slot, sha256: game?.sha256, scores }),
    });
    if (!response.ok)
      throw new Error(
        "The arcade could not save your progress. Please try again.",
      );
    return response.json();
  }

  useEffect(() => {
    if (!game) return;
    let cancelled = false;
    request("status")
      .then((data) => {
        if (!cancelled)
          setProgress((current) => (current.played ? current : data));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [game]);

  useEffect(() => {
    if (!active || !game || !origin) return;
    const child = frame.current?.contentWindow;
    if (!child) return;
    let disposed = false;
    let ready = false;
    const post = (type: string, extra = {}) =>
      child.postMessage({ protocol, type, ...extra }, origin);
    const timer = window.setTimeout(() => {
      if (ready) return;
      setMessage("The game didn’t connect. Open it again to retry.");
      stopRef.current();
    }, 15000);
    const listener = (event: MessageEvent) => {
      if (
        event.source !== child ||
        event.origin !== origin ||
        event.data?.protocol !== protocol
      )
        return;
      switch (event.data.type) {
        case "ready-probe":
          post("hello");
          break;
        case "ready":
          if (ready) return;
          ready = true;
          setLoaded(true);
          post("activate", { checkpoint: checkpoint.current });
          break;
        case "checkpoint":
          if (!ready) return;
          try {
            const json = JSON.stringify(event.data.state);
            if (json && json.length <= 65536)
              checkpoint.current = JSON.parse(json);
          } catch {
            /* Ignore invalid checkpoints. */
          }
          break;
        case "played":
          if (!ready || seenPlay.current) return;
          seenPlay.current = true;
          request("played")
            .then(setProgress)
            .catch(() => {
              seenPlay.current = false;
              setMessage("Play was detected. Retry to unlock your ratings.");
            });
          break;
      }
    };
    const leaveCabinet = (event: Event) => {
      if (
        event.target instanceof Node &&
        !dialog.current?.contains(event.target)
      ) {
        stopRef.current();
      }
    };
    document.addEventListener("pointerdown", leaveCabinet, true);
    document.addEventListener("focusin", leaveCabinet, true);
    window.addEventListener("message", listener);
    post("hello");
    const observer = new IntersectionObserver(([entry]) => {
      if (!disposed && !entry.isIntersecting) stopRef.current();
    });
    if (stage.current) observer.observe(stage.current);
    return () => {
      disposed = true;
      observer.disconnect();
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", leaveCabinet, true);
      document.removeEventListener("focusin", leaveCabinet, true);
      window.removeEventListener("message", listener);
      post("pause");
      setLoaded(false);
    };
  }, [active, game, origin]);

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [expanded]);

  function toggleExpand() {
    const el = dialog.current;
    if (!el) return;
    isolate();
    el.close();
    if (expanded) {
      el.show();
      expand.current?.focus();
    } else el.showModal();
    setExpanded(!expanded);
  }

  async function submit(action: "rate" | "reveal" | "played") {
    setMessage("");
    setBusy(true);
    try {
      const data = await request(action, action === "rate" ? draft : undefined);
      if (action === "reveal") setCreator(data.creator);
      else setProgress(data);
    } catch {
      setMessage("Couldn’t save or retrieve your response. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className={styles.card}
      data-slot={slot}
      aria-label={`Game ${slot}`}
    >
      <dialog
        open
        ref={dialog}
        className={styles.cabinet}
        aria-label={`Game ${slot} window`}
        onCancel={(event) => {
          event.preventDefault();
          toggleExpand();
        }}
      >
        <div className={styles.bar}>
          <h2>
            <i aria-hidden="true" />
            Game {slot}
          </h2>
          {active && (
            <button type="button" className={styles.pause} onClick={stop}>
              Pause game
            </button>
          )}
          <button
            ref={expand}
            type="button"
            onClick={toggleExpand}
            aria-expanded={expanded}
          >
            <span aria-hidden="true">{expanded ? "⊡" : "⛶"}</span>{" "}
            {expanded ? "Close" : "Expand"}
          </button>
        </div>
        <div className={styles.stage} ref={stage}>
          {active && game ? (
            <>
              <iframe
                src={game.url}
                title={`Play Game ${slot}`}
                ref={frame}
                sandbox="allow-scripts allow-same-origin"
                referrerPolicy="no-referrer"
                onLoad={() =>
                  frame.current?.contentWindow?.postMessage(
                    { protocol, type: "hello" },
                    origin!,
                  )
                }
              />
              {!loaded && (
                <span className={styles.loading} role="status">
                  Connecting to game…
                </span>
              )}
            </>
          ) : (
            <>
              <div
                className={styles.poster}
                style={{
                  backgroundImage: `url(/arcade/${slot.toLowerCase()}.webp)`,
                }}
              />
              <div className={styles.fiducials} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className={styles.placard}>
                {game ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage("");
                      activate();
                    }}
                  >
                    Open game
                  </button>
                ) : (
                  <span>Awaiting submission</span>
                )}
              </div>
            </>
          )}
        </div>
      </dialog>
      <div className={styles.panel}>
        <div className={styles.panelHeading}>
          <h3>Your rating</h3>
          <span>
            {progress.scores
              ? "Saved"
              : progress.played
                ? "Choose 1–5"
                : "Opens after play"}
          </span>
        </div>
        {progress.played ? (
          <fieldset
            className={styles.inputs}
            disabled={!!progress.scores || busy}
          >
            <legend className={styles.sr}>
              Score Game {slot} from one to five
            </legend>
            {criteria.map((label) => (
              <label key={label}>
                {label}
                <select
                  value={progress.scores?.[label] || draft[label] || ""}
                  onChange={(e) =>
                    setDraft({ ...draft, [label]: Number(e.target.value) })
                  }
                >
                  <option value="" disabled>
                    –
                  </option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
        ) : (
          <ul className={styles.traits}>
            {criteria.map((label) => (
              <li key={label}>{label}</li>
            ))}
          </ul>
        )}
        <div className={styles.actions}>
          {progress.played && !progress.scores && (
            <button
              type="button"
              disabled={busy || !criteria.every((label) => draft[label])}
              onClick={() => submit("rate")}
            >
              Save rating
            </button>
          )}
          <button
            type="button"
            disabled={!progress.scores || busy || !!creator}
            onClick={() => submit("reveal")}
          >
            {creator ? "Creator revealed" : "Reveal creator"}
          </button>
        </div>
        {creator && (
          <p role="status">
            Created by <strong>{creator}</strong>
          </p>
        )}
        {message && (
          <p role="status">
            {message}{" "}
            {seenPlay.current === false &&
              !progress.played &&
              message.startsWith("Play was") && (
                <button onClick={() => submit("played")} disabled={busy}>
                  Retry
                </button>
              )}
          </p>
        )}
      </div>
    </article>
  );
}
