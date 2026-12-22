"use client";
import { useEffect, useState } from "react";

export function SharePublication({
  id,
  snapshot = false,
  preview = false,
}: {
  id: string;
  snapshot?: boolean;
  preview?: boolean;
}) {
  const [path, setPath] = useState<string | null>(null),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const endpoint = "/api/reviews/" + id + "/sharing";
  useEffect(() => {
    let alive = true;
    if (preview) {
      setReady(true);
      setPath(null);
      return;
    }
    setReady(false);
    setPath(null);
    setMessage("");
    fetch(endpoint, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const d = await r.json();
        if (alive) {
          setPath(d.path);
          setReady(true);
        }
      })
      .catch(() => {
        if (alive)
          setMessage(
            "Sharing status could not be loaded. Reload to try again.",
          );
      });
    return () => {
      alive = false;
    };
  }, [endpoint, preview]);
  async function change(method: "POST" | "DELETE") {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(endpoint, { method });
      if (!r.ok) throw Error();
      const d = await r.json();
      setPath(d.path);
      setMessage(
        d.path
          ? "Your read-only link is ready."
          : "Sharing stopped. The previous link has expired.",
      );
    } catch {
      setMessage(
        "The change could not be confirmed. Reload to check the current status.",
      );
      setReady(false);
    } finally {
      setBusy(false);
    }
  }
  const url = path ? new URL(path, window.location.origin).href : "";
  return (
    <section
      className="publication-access"
      id="share-report"
      data-chapter="Share"
    >
      <div>
        <p className="eyebrow">Report access</p>
        <h2>
          {!ready
            ? "Share this report"
            : path
              ? "Link sharing is on."
              : "Private to you."}
        </h2>
        <p>
          Your report is saved in My Reports. Anyone you give a sharing link to
          can read{" "}
          {snapshot
            ? "the free scores and observation. Paid reviews stay private to your account."
            : "this assessment, including its findings and quoted passages."}{" "}
          You can revoke the link here.
        </p>
      </div>
      <div>
        {path ? (
          <>
            <label>
              Read-only sharing link
              <input readOnly value={url} onFocus={(e) => e.target.select()} />
            </label>
            <button
              className="button primary"
              disabled={preview || !ready || busy}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setMessage("Link copied.");
                } catch {
                  setMessage("Select and copy the link above.");
                }
              }}
            >
              Copy link
            </button>
            <button
              className="subtle-button"
              disabled={preview || !ready || busy}
              onClick={() => change("DELETE")}
            >
              Revoke link
            </button>
          </>
        ) : (
          <button
            className="button primary"
            disabled={preview || !ready || busy}
            onClick={() => change("POST")}
          >
            Create sharing link
          </button>
        )}
        <p role="status">{message}</p>
      </div>
    </section>
  );
}
