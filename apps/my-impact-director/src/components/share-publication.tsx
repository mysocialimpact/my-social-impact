"use client";
import { responseMessage } from "@/lib/customer-message";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useState } from "react";

export function SharePublication({
  id,
  snapshot = false,
  preview = false,
  canShareUltimate = false,
}: {
  id: string;
  snapshot?: boolean;
  preview?: boolean;
  canShareUltimate?: boolean;
}) {
  const [path, setPath] = useState<string | null>(null),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [recipients, setRecipients] = useState<
    { email: string; path: string; ultimate: boolean }[]
  >([]);
  const [email, setEmail] = useState("");
  const [ultimate, setUltimate] = useState(false);
  const [currentUltimate, setCurrentUltimate] = useState(false);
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
        if (!r.ok)
          throw new Error(
            responseMessage(
              { reference: (await r.json().catch(() => null))?.reference },
              "Sharing status could not be loaded. Reload to try again.",
            ),
          );
        const d = await r.json();
        if (alive) {
          setPath(d.path);
          setRecipients(d.recipients ?? []);
          setCurrentUltimate(!!d.ultimate);
          setReady(true);
        }
      })
      .catch((error) => {
        if (alive)
          setMessage(
            error instanceof Error &&
              error.message.startsWith(
                "Sharing status could not be loaded. Reload to try again.",
              )
              ? error.message
              : "Sharing status could not be loaded. Reload to try again.",
          );
      });
    return () => {
      alive = false;
    };
  }, [endpoint, preview]);
  async function change(method: "POST" | "DELETE", recipient?: string) {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch(endpoint, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: recipient, ultimate }),
      });
      if (!r.ok)
        throw new Error(
          responseMessage(
            { reference: (await r.json().catch(() => null))?.reference },
            "The change could not be confirmed. Reload to check the current status.",
          ),
        );
      const d = await r.json();
      setRecipients(d.recipients ?? []);
      if (recipient) {
        setEmail("");
        setMessage(
          method === "POST"
            ? "Invitation ready to copy and send."
            : "Invitation revoked.",
        );
        return;
      }
      setPath(d.path);
      setCurrentUltimate(!!d.ultimate);
      setMessage(
        d.path
          ? "Your read-only link is ready."
          : "Sharing stopped. The previous link has expired.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error &&
          error.message.startsWith(
            "The change could not be confirmed. Reload to check the current status.",
          )
          ? error.message
          : "The change could not be confirmed. Reload to check the current status.",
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
          Your review is private by default. Share a view-only link or invite
          someone by email. Neither gives access to the source PDF or your
          workspace.
        </p>
      </div>
      <div>
        {canShareUltimate && (
          <label>
            <input
              type="checkbox"
              checked={ultimate}
              onChange={(e) => setUltimate(e.target.checked)}
            />{" "}
            Include my completed Ultimate AI review in new links
          </label>
        )}
        {path ? (
          <>
            <label>
              {currentUltimate
                ? "Ultimate AI view-only link"
                : snapshot
                  ? "Free Snapshot view-only link"
                  : "View-only link"}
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void change("POST", email);
          }}
        >
          <label>
            Invite a named recipient
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              required
              autoComplete="off"
            />
          </label>
          <button
            className="button secondary"
            disabled={preview || !ready || busy}
          >
            Create invitation
          </button>
          <p>
            Copy the invitation and send it to the recipient. They must sign in
            using this email address.
          </p>
        </form>
        {recipients.map((r) => (
          <div key={r.email}>
            <label>
              {r.email} · {r.ultimate ? "Ultimate AI" : "View only"}
              <input
                readOnly
                value={new URL(r.path, window.location.origin).href}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <button
              type="button"
              className="subtle-button"
              disabled={busy}
              onClick={() => change("DELETE", r.email)}
            >
              Revoke invitation
            </button>
          </div>
        ))}
        {message.includes("could not") ||
        message.startsWith("Select and copy") ? (
          <CustomerError unexpected message={message} />
        ) : (
          <p role="status">{message}</p>
        )}
      </div>
    </section>
  );
}
