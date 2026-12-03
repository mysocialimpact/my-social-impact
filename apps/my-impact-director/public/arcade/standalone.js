// Gallery lifecycle for unchanged, single-loop canvas submissions.
// The opaque sandbox isolates the game from accounts, payments and other slots.
(() => {
  const protocol = "mid.arcade.v1";
  const host = location.origin;
  const send = (type) => parent.postMessage({ protocol, type }, host);
  const schedule = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  const pending = new Map();
  const audio = new Set();
  const suspendedAudio = new Set();
  const game = location.pathname.split("/")[2];
  let active = false,
    sequence = 0;
  function run(entry) {
    entry.handle = schedule((time) => {
      entry.handle = null;
      if (!active) return;
      pending.delete(entry.id);
      entry.callback(time);
    });
  }
  window.requestAnimationFrame = (callback) => {
    const entry = { id: ++sequence, callback, handle: null };
    pending.set(entry.id, entry);
    if (active) run(entry);
    return entry.id;
  };
  window.cancelAnimationFrame = (id) => {
    const entry = pending.get(id);
    if (entry?.handle != null) cancel(entry.handle);
    pending.delete(id);
  };
  // Suspend and restore only contexts which the game itself has running.
  for (const name of ["AudioContext", "webkitAudioContext"]) {
    const Native = window[name];
    if (Native)
      window[name] = class extends Native {
        constructor(...args) {
          super(...args);
          audio.add(this);
        }
      };
  }
  function pause() {
    if (!active) return;
    active = false;
    if (game === "fun-police") window.dispatchEvent(new Event("wonder-pause"));
    for (const entry of pending.values()) {
      if (entry.handle !== null) cancel(entry.handle);
      entry.handle = null;
    }
    for (const context of audio)
      if (context.state === "running") {
        suspendedAudio.add(context);
        context.suspend().catch(() => {});
      }
  }
  function activate() {
    if (active || document.hidden) return;
    active = true;
    for (const entry of pending.values()) run(entry);
    for (const context of suspendedAudio) context.resume().catch(() => {});
    suspendedAudio.clear();
  }
  window.addEventListener("message", (event) => {
    if (
      event.source !== parent ||
      event.origin !== host ||
      event.data?.protocol !== protocol
    )
      return;
    if (event.data.type === "hello" && document.readyState !== "loading")
      send("ready");
    if (event.data.type === "activate") activate();
    if (event.data.type === "pause") pause();
    if (game === "fun-police" && event.data.type === "wonder-bests" && active) {
      window.dispatchEvent(
        new CustomEvent("wonder-bests", {
          detail: { easy: event.data.easy, hard: event.data.hard },
        }),
      );
    }
  });
  window.addEventListener("pagehide", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  document.addEventListener("DOMContentLoaded", () => send("ready-probe"));
  if (game === "fun-police") {
    window.addEventListener("wonder-bests-request", () => {
      if (active) send("wonder-bests-request");
    });
    window.addEventListener("wonder-best", ({ detail }) => {
      if (
        active &&
        ["easy", "hard"].includes(detail?.difficulty) &&
        Number.isSafeInteger(detail.score) &&
        detail.score > 0
      ) {
        parent.postMessage(
          {
            protocol,
            type: "wonder-best",
            difficulty: detail.difficulty,
            score: detail.score,
          },
          host,
        );
      }
    });
    // E reports its first intentional in-game shot from its own input handler.
    window.addEventListener("wonder-played", () => {
      if (active) send("played");
    });
    return;
  }
  // Fit the lamplighter's entire authored cabinet, including its separate
  // touchscreen controls. The canvas and controls share one uniform scale.
  if (game === "afterglow")
    document.addEventListener("DOMContentLoaded", () => {
      const body = document.body;
      document.documentElement.style.overflow = "hidden";
      function fit() {
        const scale = Math.min(
          1,
          innerHeight / body.offsetHeight,
          innerWidth / body.offsetWidth,
        );
        body.style.transformOrigin = "top center";
        body.style.transform = document.fullscreenElement
          ? ""
          : "scale(" + scale + ")";
      }
      new ResizeObserver(fit).observe(body);
      window.addEventListener("resize", fit);
      document.addEventListener("fullscreenchange", fit);
      fit();
    });
  let started = false;
  function recordInput(event) {
    if (!active || !event.isTrusted) return;
    const key = event.type === "keydown" ? event.code : "";
    if (game === "ripple-run") {
      if (!started) {
        started =
          event.target instanceof HTMLCanvasElement ||
          ["Enter", "Space"].includes(key);
        return;
      }
    } else {
      const playing =
        game === "sparkline"
          ? document.querySelector("#veil")?.hidden &&
            document.querySelector("#pauseBadge")?.hidden
          : game === "afterglow"
            ? document.querySelector("#overlay")?.classList.contains("hidden")
            : document.querySelector("#cover")?.hidden;
      if (!playing) return;
      if (!key && event.target.closest?.("#left,#right,#pulse,#burstButton")) {
        send("played");
        return;
      }
    }
    if (
      event.target instanceof HTMLCanvasElement ||
      [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "KeyA",
        "KeyD",
        "Space",
      ].includes(key) ||
      (!key &&
        event.target.closest?.("#screen") &&
        !event.target.closest("button"))
    )
      send("played");
  }
  window.addEventListener("pointerdown", recordInput, true);
  window.addEventListener("keydown", recordInput, true);
})();
