"use client";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { onboardingTestAddress } from "@/lib/onboarding-test";
import { api } from "./session";
export function AccessLink() {
  const captured = useRef(false);
  const [token, setToken] = useState<string | null>(null),
    [wrongWindow, setWrongWindow] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (captured.current) return;
    captured.current = true;
    const fragment = window.location.hash.slice(1);
    const rehearsal = new URLSearchParams(window.location.search).get(
      "rehearsal",
    );
    if (rehearsal) {
      api("/api/account")
        .then(({ user }) => {
          if (
            user &&
            !user.anonymous &&
            user.email !== onboardingTestAddress(rehearsal)
          )
            setWrongWindow(true);
          else setToken(fragment);
        })
        .catch(() =>
          setError(
            "Couldn’t check the current session. Open the email link again in your private window.",
          ),
        );
    } else setToken(fragment);
    window.history.replaceState(null, "", "/access");
  }, []);
  return (
    <div className="account-card">
      <h2>Confirm your email.</h2>
      <p>
        Confirm your address to open your private workspace and continue where
        you left off.
      </p>
      <button
        className="button primary"
        disabled={!token || busy}
        onClick={async () => {
          setBusy(true);
          try {
            const d = await api("/api/save", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ action: "redeem", token }),
            });
            window.location.replace(d.destination);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Please try again.");
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening your workspace…" : "Confirm email and continue"}
      </button>
      {wrongWindow && (
        <CustomerError
          unexpected={false}
          message="You’re already signed in here. Copy the original email link into the private window where you started the test."
        />
      )}
      {token === "" && !wrongWindow && (
        <CustomerError
          unexpected={false}
          message="Use the complete private link in your email. If you refreshed this page, open the email link again."
        />
      )}
      {error && <CustomerError message={error} />}
      <p>
        <Link href="/login">Log in or recover access</Link>
      </p>
    </div>
  );
}
