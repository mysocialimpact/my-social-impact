// Host transport only. Each submission owns its rendering, controls, state and audio.
export function connectArcade({ activate, pause, parents = [] }) {
  const protocol = "mid.arcade.v1";
  const allowed = new Set([
    "https://www.myimpactdirector.com",
    "https://myimpactdirector.com",
    ...parents,
  ]);
  let host,
    active = false;
  const send = (type, fields = {}) => {
    if (host) parent.postMessage({ protocol, type, ...fields }, host);
  };
  function suspend() {
    if (active) {
      active = false;
      pause();
    }
  }
  function receive(event) {
    if (
      event.source !== parent ||
      parent === window ||
      !allowed.has(event.origin) ||
      event.data?.protocol !== protocol
    )
      return;
    if (event.data.type === "hello") {
      host = event.origin;
      send("ready");
    } else if (event.origin === host) {
      if (event.data.type === "activate" && !active) {
        active = true;
        activate(event.data.checkpoint);
      } else if (event.data.type === "pause") suspend();
    }
  }
  const hidden = () => {
    if (document.hidden) suspend();
  };
  window.addEventListener("message", receive);
  window.addEventListener("pagehide", suspend);
  document.addEventListener("visibilitychange", hidden);
  // Also announce after delayed asset setup if the host already sent hello.
  for (const origin of allowed)
    parent.postMessage({ protocol, type: "ready-probe" }, origin);
  return {
    played() {
      if (active) send("played");
    },
    checkpoint(state) {
      if (active) send("checkpoint", { state });
    },
    disconnect() {
      suspend();
      window.removeEventListener("message", receive);
      window.removeEventListener("pagehide", suspend);
      document.removeEventListener("visibilitychange", hidden);
    },
  };
}
