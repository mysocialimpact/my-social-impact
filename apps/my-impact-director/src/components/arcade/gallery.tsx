"use client";

import { useEffect, useRef, useState } from "react";
import { criteria, currentGame, type Slot, type Scores } from "@/lib/arcade";
import styles from "./arcade.module.css";

const protocol = "mid.arcade.v1";
type Progress = { played: boolean; scores: Scores | null };
const initial: Progress = { played: false, scores: null };
const bestKey = (difficulty: "easy" | "hard") =>
  `wonder-parade-v2-best-${difficulty}`;

export function Gallery({
  slots,
  featured = false,
}: {
  slots: Slot[];
  featured?: boolean;
}) {
  const [active, setActive] = useState<Slot | null>(null);
  useEffect(() => {
    const stop = () => setActive(null);
    const visibility = () => {
      if (document.hidden) stop();
    };
    let blurTimer: number;
    const checkWindowFocus = () => {
      // Focusing an iframe also blurs its parent window.
      window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (!document.hasFocus()) stop();
      }, 0);
    };
    window.addEventListener("blur", checkWindowFocus);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", stop);
    return () => {
      window.clearTimeout(blurTimer);
      window.removeEventListener("blur", checkWindowFocus);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", stop);
    };
  }, []);
  return (
    <div className={styles.grid}>
      {slots.map((slot) => (
        <Cabinet
          key={slot}
          featured={featured}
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
  featured,
  slot,
  active,
  activate,
  stop,
  isolate,
}: {
  featured: boolean;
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
  const best = useRef({ easy: 0, hard: 0 });
  const [expanded, setExpanded] = useState(false);
  const [progress, setProgress] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [creator, setCreator] = useState("");
  const [draft, setDraft] = useState<Partial<Scores>>({});
  const [loaded, setLoaded] = useState(false);
  const standalone = game?.url.startsWith("/games/") ?? false;
  const origin = standalone ? "null" : game && new URL(game.url).origin;
  const targetOrigin = standalone ? "*" : origin;
  const [opened, setOpened] = useState(false);
  const compact = game?.url === "/games/ripple-run/index.html";
  useEffect(() => {
    const box = stage.current;
    const iframe = frame.current;
    if (!compact || !box || !iframe) return;
    // Select the author's compact layout at every size, then scale uniformly.
    const size = () => {
      const scale = Math.max(1, box.clientWidth / 500);
      iframe.style.width = box.clientWidth / scale + "px";
      iframe.style.height = box.clientHeight / scale + "px";
      iframe.style.transformOrigin = "top left";
      iframe.style.transform = "scale(" + scale + ")";
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(box);
    return () => observer.disconnect();
  }, [opened, compact]);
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
    if (!active || !game || !origin || !targetOrigin) return;
    const child = frame.current?.contentWindow;
    if (!child) return;
    let disposed = false;
    let ready = false;
    const post = (type: string, extra = {}) =>
      child.postMessage({ protocol, type, ...extra }, targetOrigin);
    const wonder = slot === "E" && game.url === "/games/fun-police/index.html";
    // The opaque frame can exchange only these two personal scores. Its
    // message never supplies a storage key or touches a rating or account.
    const syncBest = (difficulty: "easy" | "hard", score = 0) => {
      const key = bestKey(difficulty);
      best.current[difficulty] = Math.max(best.current[difficulty], score);
      try {
        const stored = Number(localStorage.getItem(key));
        if (Number.isSafeInteger(stored) && stored > 0)
          best.current[difficulty] = Math.max(best.current[difficulty], stored);
        if (score > 0 && best.current[difficulty] !== stored)
          localStorage.setItem(key, String(best.current[difficulty]));
      } catch {
        // Storage may be disabled. Keep the record for the current page.
      }
    };
    const sendBests = () => {
      if (!wonder || !ready || disposed) return;
      syncBest("easy");
      syncBest("hard");
      post("wonder-bests", best.current);
    };
    const storageChanged = (event: StorageEvent) => {
      if (event.key === bestKey("easy") || event.key === bestKey("hard"))
        sendBests();
    };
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
          frame.current?.focus({ preventScroll: true });
          post("activate", { checkpoint: checkpoint.current });
          sendBests();
          break;
        case "wonder-bests-request":
          sendBests();
          break;
        case "wonder-best": {
          if (!wonder || !ready) return;
          const { difficulty, score } = event.data;
          if (
            (difficulty !== "easy" && difficulty !== "hard") ||
            !Number.isSafeInteger(score) ||
            score <= 0
          )
            return;
          const save = () => {
            syncBest(difficulty, score);
            sendBests();
          };
          // Two simultaneous cabinets can finish the same difficulty.
          if (navigator.locks) {
            void navigator.locks.request(bestKey(difficulty), save).catch(save);
          } else save();
          break;
        }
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
    if (wonder) window.addEventListener("storage", storageChanged);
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
      if (wonder) window.removeEventListener("storage", storageChanged);
      post("pause");
      setLoaded(false);
    };
  }, [active, game, origin, targetOrigin, slot]);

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

  const ratingPanel = (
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
      {game?.ballot === "browser" && (
        <p className={styles.localNote}>
          Your four scores stay in this browser for 90 days.
        </p>
      )}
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
              {label === "Meaning" ? "Impact & Meaning" : label}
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
            <li key={label}>
              {label === "Meaning" ? "Impact & Meaning" : label}
            </li>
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
      {message &&
        (!featured || !message.startsWith("The game didn’t connect")) && (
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
  );
  return (
    <article
      id={`game-${slot.toLowerCase()}`}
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
            <span>
              Game {slot}
              {game?.title && (
                <small>{game.title.replace(/ arcade game$/, "")}</small>
              )}
            </span>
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
          {game && (active || (standalone && opened)) && (
            <>
              <iframe
                src={game.url}
                title={game.title || `Play Game ${slot}`}
                hidden={!active}
                allow={
                  game.url.includes("/sparkline/")
                    ? "fullscreen"
                    : "autoplay *; fullscreen *"
                }
                allowFullScreen
                scrolling="no"
                ref={frame}
                sandbox={
                  standalone
                    ? "allow-scripts"
                    : "allow-scripts allow-same-origin"
                }
                referrerPolicy="no-referrer"
                onLoad={() =>
                  frame.current?.contentWindow?.postMessage(
                    { protocol, type: "hello" },
                    targetOrigin!,
                  )
                }
              />
              {active && !loaded && (
                <span className={styles.loading} role="status">
                  Connecting to game…
                </span>
              )}
            </>
          )}
          {!active && (
            <>
              <div
                className={standalone ? styles.titleScreen : styles.poster}
                style={{
                  backgroundImage: `url(/arcade/${standalone ? game!.url.split("/")[2] : slot.toLowerCase()}.webp)`,
                }}
              />
              {!standalone && (
                <div className={styles.fiducials} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              )}
              <div className={styles.placard}>
                {game ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMessage("");
                      setOpened(true);
                      activate();
                    }}
                  >
                    {standalone && opened
                      ? "Resume game"
                      : featured
                        ? "Play " + game.title
                        : "Open game"}
                  </button>
                ) : (
                  <span>Awaiting submission</span>
                )}
              </div>
            </>
          )}
        </div>
      </dialog>
      {!featured && game?.instructions && (
        <section
          className={styles.instructions}
          aria-labelledby={`how-to-${slot}`}
        >
          <h3 id={`how-to-${slot}`}>How to play</h3>
          <p>{game.instructions.goal}</p>
          <dl>
            <dt>Start</dt>
            <dd>{game.instructions.start}</dd>
            {game.instructions.mouse && (
              <>
                <dt>Mouse</dt>
                <dd>{game.instructions.mouse}</dd>
              </>
            )}
            <dt>Keyboard</dt>
            <dd>{game.instructions.keyboard}</dd>
            <dt>Touch</dt>
            <dd>{game.instructions.touch}</dd>
          </dl>
        </section>
      )}
      {featured && message.startsWith("The game didn’t connect") && (
        <p role="status" className={styles.featureError}>
          {message}
        </p>
      )}
      {featured ? (
        <details className={styles.featureBallot}>
          <summary>Rate this game &amp; reveal its creator</summary>
          {ratingPanel}
        </details>
      ) : (
        ratingPanel
      )}
    </article>
  );
}
