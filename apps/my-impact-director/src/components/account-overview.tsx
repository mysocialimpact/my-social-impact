"use client";
import { PageHero } from "@/components/page-hero";
import Link from "next/link";
import { useState } from "react";
import { logOut, useSession } from "./session";

export function AccountOverview({ upgrades }: { upgrades: React.ReactNode }) {
  const { user, loading, error } = useSession();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogOut() {
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logOut();
    } catch (cause) {
      setLogoutError(
        cause instanceof Error
          ? cause.message
          : "Unable to log out. Please try again.",
      );
      setLoggingOut(false);
    }
  }

  if (loading)
    return (
      <div className="account-wrap account-entry">
        <p role="status">Opening your account…</p>
      </div>
    );
  if (error)
    return (
      <PageHero className="account-entry">
        <h1>Your account</h1>
        <div>
          <p role="alert">{error}</p>
          <button
            className="button secondary"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      </PageHero>
    );
  if (!user || user.anonymous)
    return (
      <PageHero className="account-entry">
        <h1>Your account</h1>
        <div>
          <p>
            Sign in to open your reports and see what’s included in your
            account.
          </p>
          <Link className="button primary" href="/login?next=/account">
            Log in / Sign up
          </Link>
        </div>
      </PageHero>
    );
  return (
    <>
      <PageHero
        tools={
          <div className="account-session-actions">
            <button
              type="button"
              className="button secondary"
              disabled={loggingOut}
              onClick={handleLogOut}
            >
              {loggingOut ? "Logging out…" : "Log out"}
            </button>
            {logoutError && <p role="alert">{logoutError}</p>}
          </div>
        }
      >
        <div className="plan-title">
          <h1>
            Your report <em>account.</em>
          </h1>
          <p>
            Open your saved snapshots and purchased reviews. Each new snapshot
            looks at one question about your report. A complete review also
            examines how its pages communicate.
          </p>
          <div className="plan-actions">
            <Link className="button primary" href="/reviews">
              Open My Progress
            </Link>
            <a className="account-text-link" href="#review-upgrades">
              Explore upgrades
            </a>
            <Link href="/account/research">Research permissions</Link>
          </div>
        </div>
        <aside className="plan-includes" aria-labelledby="account-includes">
          <h2 id="account-includes">Choose one free perspective</h2>
          <ul>
            <li>
              <Link href="/methodology#claims">Social Impact Claims Code</Link>
            </li>
            <li>
              <Link href="/methodology#excellence">
                Social Impact Excellence
              </Link>
            </li>
          </ul>
        </aside>
      </PageHero>
      <section
        className="account-upgrades"
        id="review-upgrades"
        data-chapter="Review upgrades"
        aria-labelledby="upgrades-title"
      >
        <div className="account-wrap">
          <div className="upgrade-intro">
            <div>
              <h2 id="upgrades-title">
                Take a review <em>further.</em>
              </h2>
            </div>
            <p>
              Choose a complete review for one report. Advanced AI, Ultimate AI
              and Human Intelligence each include all three perspectives.
            </p>
          </div>
          {upgrades}
          <Link className="account-text-link" href="/pricing#ai">
            Compare the full review options
          </Link>
        </div>
      </section>
      <div
        className="account-wrap account-details"
        id="account-details"
        data-chapter="Account details"
      >
        <section aria-labelledby="account-payments">
          <h2 id="account-payments">Payments &amp; receipts</h2>
          <p>
            Open a report to see its purchase options and any eligible upgrade
            credit. Your checkout shows the amount and payment recipient before
            you pay.
          </p>
        </section>
        <section aria-labelledby="account-signin">
          <h2 id="account-signin">Sign-in &amp; security</h2>
          <p className="account-identity">{user.email}</p>
          <p>
            {user.emailVerified
              ? "Email verified."
              : "Verify this address to receive your detailed reports."}
          </p>
          <div className="account-setting-links">
            {!user.emailVerified && (
              <Link
                href="/account/security#verify-email"
                className="account-text-link"
              >
                Verify email
              </Link>
            )}
            <Link className="account-text-link" href="/account/security">
              Manage account settings
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
