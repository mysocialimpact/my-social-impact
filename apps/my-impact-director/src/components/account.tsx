"use client";
import { CustomerError } from "@/components/customer-error";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { api } from "./session";
import { authClient } from "@/lib/auth-client";
import { funderReviewEntry } from "@/lib/funder-journey";
import { safeReturnPath } from "@/lib/return-path";
export function Account({
  next = "/reviews",
  email = "",
  embedded = false,
  onAuthenticated,
}: {
  next?: string;
  initialMode?: "login" | "signup";
  setup?: boolean;
  email?: string;
  name?: string;
  embedded?: boolean;
  onAuthenticated?: () => void;
}) {
  const [options, setOptions] = useState<{
    google: boolean;
    apple: boolean;
    email: boolean;
  } | null>(null);
  const [address, setAddress] = useState(email),
    [showEmail, setShowEmail] = useState(!!email),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  const emailId = useId();
  useEffect(() => {
    api("/api/account/options")
      .then(setOptions)
      .catch(() =>
        setError(
          "We couldn’t load sign-in options. Please refresh and try again.",
        ),
      );
  }, []);
  const destination = safeReturnPath(next);
  function returnAfterSignIn() {
    const target = new URL(destination, location.origin);
    try {
      if (sessionStorage.getItem("mid-charity-impact-reports") === "1")
        target.searchParams.set("from", "sorp2026");
    } catch {
      /* Use the normal account destination without tab storage. */
    }
    return target.pathname + target.search + target.hash;
  }
  async function social(provider: "google" | "apple") {
    setBusy(provider);
    setError("");
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: `/auth/complete?next=${encodeURIComponent(returnAfterSignIn())}`,
        errorCallbackURL:
          "/login?auth_error=1&next=" + encodeURIComponent(returnAfterSignIn()),
      });
      if (result.error)
        throw new Error(
          "We couldn’t complete sign-in. Try again or continue with email.",
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy("");
    }
  }
  async function emailSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("email");
    setError("");
    try {
      await api("/api/visitor", { method: "POST" });
      const result = await api("/api/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: address,
          account: true,
          next: returnAfterSignIn(),
        }),
      });
      if (result.verified) {
        window.dispatchEvent(new Event("mid-session-refresh"));
        if (onAuthenticated) onAuthenticated();
        else window.location.assign(returnAfterSignIn());
      } else setSent(true);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "We couldn’t send your link. Please try again.",
      );
    } finally {
      setBusy("");
    }
  }
  return (
    <div
      className={`account-card unified-account ${embedded ? "is-embedded" : ""}`}
    >
      <h2>{sent ? "Check your inbox." : "Sign in or create an account."}</h2>
      <p>
        {sent ? (
          <>
            We’ve sent a secure sign-in link to <strong>{address}</strong>. Open
            it to continue. It works once and expires in 30 minutes.
          </>
        ) : embedded &&
          ["/review#upload", funderReviewEntry + "#upload"].includes(
            destination,
          ) ? (
          "We’ll send a secure link to your email, or you can use Google or Apple."
        ) : (
          "Sign in to see your saved reports. If you’re new here, we’ll create your free account."
        )}
      </p>
      {!sent && (
        <>
          <div className="social-signin-options">
            <button
              type="button"
              className="button social-signin email-choice"
              disabled={!options?.email || !!busy}
              aria-expanded={showEmail}
              onClick={() => setShowEmail(!showEmail)}
            >
              <span className="provider-mark" aria-hidden="true">
                @
              </span>
              Continue with email
            </button>
            {showEmail && (
              <form onSubmit={emailSignIn}>
                <label htmlFor={emailId}>Email address</label>
                <input
                  id={emailId}
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
                <button className="button primary" disabled={!!busy}>
                  {busy === "email"
                    ? "Sending your link…"
                    : "Email my sign-in link →"}
                </button>
                <p className="fine-print">
                  No password to remember. No marketing subscription.
                </p>
              </form>
            )}
            <button
              type="button"
              className="button social-signin"
              disabled={!options?.google || !!busy}
              onClick={() => social("google")}
            >
              <span className="provider-mark" aria-hidden="true">
                G
              </span>
              {busy === "google" ? "Opening Google…" : "Continue with Google"}
            </button>
            <button
              type="button"
              className="button social-signin"
              disabled={!options?.apple || !!busy}
              onClick={() => social("apple")}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="24"
                height="24"
              >
                <path
                  fill="currentColor"
                  d="M17 12c0-2 1.5-3.2 1.6-3.3-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.4.8-.7 0-1.8-.8-3-.8C6.6 7 4 9 4 12.8c0 2.3.8 4.7 1.9 6.3.9 1.3 1.8 2.7 3.2 2.6 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.4 0 2.3-1.3 3.1-2.6.9-1.5 1.3-2.9 1.3-3-.1 0-2.9-1.1-2.9-4.1ZM14.7 5.5c.7-.9 1.2-2.1 1.1-3.4-1.1.1-2.5.7-3.3 1.6-.7.8-1.3 2-1.1 3.2 1.2.1 2.5-.6 3.3-1.4Z"
                />
              </svg>
              {busy === "apple" ? "Opening Apple…" : "Continue with Apple"}
            </button>
          </div>
          {options && !options.google && !options.apple && (
            <p className="fine-print">
              {options.email
                ? "Google and Apple aren’t available yet. Use email to sign in or create your free account."
                : "Sign-in is temporarily unavailable. Please try again shortly."}
            </p>
          )}
        </>
      )}
      {sent && (
        <>
          <p className="fine-print">
            Can’t see it? Check spam and junk. Keep this page open if you want
            to change the address.
          </p>
          <button
            className="text-link"
            onClick={() => {
              setSent(false);
              setShowEmail(true);
            }}
          >
            Use a different address or request another link
          </button>
        </>
      )}
      {error && <CustomerError message={error} />}
      <p className="fine-print">
        Your account and first one-perspective snapshot are free. By continuing,
        you agree to our <Link href="/terms">terms</Link> and{" "}
        <Link href="/privacy">privacy notice</Link>. Marketing is optional and
        separate.
      </p>
    </div>
  );
}
