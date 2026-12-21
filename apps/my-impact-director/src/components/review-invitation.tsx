"use client";

import { CustomerError } from "@/components/customer-error";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, useSession } from "./session";

type Invitation = {
  nonce: string;
  recipient: string;
  path: string;
  claimed: boolean;
};

export function FounderInvitations({ id }: { id: string }) {
  const [list, setList] = useState<Invitation[]>([]),
    [email, setEmail] = useState(""),
    [permission, setPermission] = useState(false),
    [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  const endpoint = "/api/reviews/" + id + "/invitations";
  useEffect(() => {
    let active = true;
    api(endpoint)
      .then((d) => {
        if (active) setList(d.invitations);
      })
      .catch((e) => {
        if (active) setMessage(e.message);
      });
    return () => {
      active = false;
    };
  }, [endpoint]);
  async function update(method: "POST" | "DELETE", body: object) {
    setPending(true);
    setMessage("");
    try {
      const d = await api(endpoint, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      setList(d.invitations);
      setEmail("");
      setPermission(false);
      setMessage(
        method === "POST"
          ? "Your invitation is ready to copy and send."
          : "Invitation revoked.",
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <section id="founder-outreach" className="founder-invitations">
      <h2>Invite the organisation</h2>
      <p>Preview the reading experience before sharing a published report.</p>
      <p>
        <Link href={`/reviews/${id}?audience=visitor`}>
          Preview before registration
        </Link>{" "}
        ·{" "}
        <Link href={`/reviews/${id}?audience=customer`}>
          Preview the registered review
        </Link>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void update("POST", { email, permission });
        }}
      >
        <label>
          Recipient email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            required
            checked={permission}
            onChange={(e) => setPermission(e.target.checked)}
          />{" "}
          I have permission to share this published PDF and its assessment with
          this recipient.
        </label>
        <p>
          Anyone with the link can see the preview. Only the invited address can
          save the PDF and review to an account. Revoking a link leaves
          previously saved copies available.
        </p>
        <button className="button secondary" disabled={pending}>
          Create invitation link
        </button>
      </form>
      <ul>
        {list.map((i) => (
          <li key={i.nonce}>
            <strong>{i.recipient}</strong> ·{" "}
            {i.claimed ? "Saved" : "Ready to share"}
            <br />
            <input
              aria-label={"Invitation link for " + i.recipient}
              readOnly
              value={window.location.origin + i.path}
              onFocus={(e) => e.target.select()}
            />
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    window.location.origin + i.path,
                  );
                  setMessage("Link copied.");
                } catch {
                  setMessage("Select and copy the invitation link above.");
                }
              }}
            >
              Copy link
            </button>{" "}
            <button
              type="button"
              disabled={pending}
              onClick={() => void update("DELETE", { nonce: i.nonce })}
            >
              Revoke link
            </button>
          </li>
        ))}
      </ul>
      <p role="status">{message}</p>
    </section>
  );
}

export function InvitationClaim({ nonce }: { nonce: string }) {
  const router = useRouter(),
    { loading, user, error: sessionError } = useSession();
  const [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  const login =
    "/login?next=" + encodeURIComponent("/reviews/invitation/" + nonce);
  useEffect(() => {
    if (loading || sessionError) return;
    if (!user?.emailVerified || user.anonymous) {
      router.replace(login);
      return;
    }
    let active = true;
    setError("");
    api("/api/invitations/" + nonce, { method: "POST" })
      .then((d) => {
        if (active) router.replace("/reviews/" + d.id + "?results=1");
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [loading, user, sessionError, nonce, login, router, attempt]);
  return (
    <section className="snapshot-reader">
      <h1>Your digital review</h1>
      {sessionError || error ? <CustomerError message={sessionError || error}/> : <p role="status">Opening your saved review…</p>}
      {Boolean(error || sessionError) && (
        <>
          <button
            className="button secondary"
            onClick={() => {
              window.dispatchEvent(new Event("mid-session-refresh"));
              setAttempt((x) => x + 1);
            }}
          >
            Try again
          </button>{" "}
          {user && (
            <button
              onClick={async () => {
                try {
                  await api("/api/account", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ action: "logout" }),
                  });
                  location.assign(login);
                } catch (e) {
                  setError(
                    e instanceof Error ? e.message : "Please try again.",
                  );
                }
              }}
            >
              Use the invited email address
            </button>
          )}
        </>
      )}
    </section>
  );
}
