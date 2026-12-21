"use client";
import { useEffect, useState } from "react";
async function access(body?: object) {
  const r = await fetch("/api/byoi/access", {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!r.ok) throw Error();
  return r.json();
}
export function Consent({
  params,
  writable,
}: {
  params: string;
  writable: boolean;
}) {
  const [write, setWrite] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  return (
    <>
      {writable && (
        <label>
          <input
            type="checkbox"
            checked={write}
            onChange={(e) => setWrite(e.target.checked)}
          />{" "}
          Also allow creating and editing drafts and recording Gmail-verified
          sends and replies.
        </label>
      )}
      <p>
        No Gmail sending permission. Review and approve each email separately in
        ChatGPT.
      </p>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const { url } = await access({ action: "allow", params, write });
            location.assign(url);
          } catch {
            setError(true);
            setBusy(false);
          }
        }}
      >
        {busy
          ? "Connecting…"
          : write
            ? "Allow reading and writing"
            : "Allow reading only"}
      </button>{" "}
      <a href="/founder/intelligence">Cancel without connecting</a>
      {error && (
        <p role="alert">
          Connection failed. Restart the connection in ChatGPT.
        </p>
      )}
    </>
  );
}
type Check = {
  read_at?: string;
  write_at?: string;
  writable?: boolean;
  expires?: string;
};
export function Byoi() {
  const [state, set] = useState<Check>(),
    [busy, B] = useState(true),
    [message, M] = useState(""),
    [confirm, C] = useState(false);
  async function check(revoke = false) {
    B(true);
    M("");
    try {
      if (revoke) {
        await access({ action: "revoke" });
        C(false);
        M("Access revoked.");
      }
      set(await access());
    } catch {
      set(undefined);
      M("Couldn’t verify access. Try again.");
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    void check();
    const focus = () => {
      void check();
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, []);
  const label = busy
    ? "Checking…"
    : !state
      ? "Status unavailable"
      : state.write_at
        ? "Write connected"
        : state.read_at
          ? "Read connected"
          : state.expires
            ? "Authorised · awaiting first read"
            : "Browser only · not connected";
  return (
    <details id="doris" style={{ overflowWrap: "anywhere" }}>
      <summary style={{ cursor: "pointer" }}>
        <strong>Doris</strong> · Bring Your Own Intelligence · {label}
      </summary>
      <p>
        Talk to Doris in ChatGPT. My Impact Director keeps your contacts,
        opportunities and drafts together. With your permission, Doris can read
        the latest records and save draft changes here.
      </p>
      <p>
        Try “Doris, show me my three strongest opportunities and suggest a first
        email. Don’t send it.”
      </p>
      <p>
        You review, edit and send each email yourself. Connecting Doris gives
        her no send button. With read-only Gmail connected, Doris can check a
        specific message before recording a send or reply.
      </p>
      <p>
        <a
          style={{ color: "inherit", textDecoration: "underline" }}
          href="https://chatgpt.com/plugins/plugin_asdk_app_6b2903a24964819192bc0d76b98b7918"
          target="_blank"
          rel="noopener noreferrer"
        >
          Open My Impact Director in ChatGPT ↗
        </a>{" "}
        {state?.expires ? "and choose Try in chat." : "and choose Connect."}
      </p>
      {state?.expires && !state.read_at && (
        <p>
          Permission granted. Ask Doris to read your drafts in ChatGPT, then
          refresh access here.
        </p>
      )}
      {state?.writable && !state.write_at && (
        <p>
          Draft editing is allowed. The first successful change confirms write
          access.
        </p>
      )}
      {state?.read_at && (
        <p>
          Last read {new Date(state.read_at).toLocaleString()}
          {state.write_at
            ? " · Last write " + new Date(state.write_at).toLocaleString()
            : state.writable
              ? " · Write untested"
              : " · Read only"}
        </p>
      )}
      <button disabled={busy} onClick={() => check()}>
        Refresh access
      </button>{" "}
      {state?.expires &&
        (confirm ? (
          <>
            <button disabled={busy} onClick={() => check(true)}>
              Revoke ChatGPT access now
            </button>{" "}
            <button onClick={() => C(false)}>Keep access</button>
          </>
        ) : (
          <button onClick={() => C(true)}>Review revocation</button>
        ))}
      <span role="status">{message}</span>
    </details>
  );
}
