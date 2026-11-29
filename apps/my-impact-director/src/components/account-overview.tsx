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
            Your <em>free</em> account.
          </h1>
          <p>
            Everyday AI gives you three ways to look at one impact report.
            Explore the evidence behind your claims, how you manage impact and
            how clearly your report tells the story.
          </p>
          <div className="plan-actions">
            <Link className="button primary" href="/reviews">
              Open My Reports
            </Link>
            <a className="account-text-link" href="#review-upgrades">
              Explore upgrades
            </a>
            <Link href="/account/research">Research permissions</Link>
          </div>
        </div>
        <aside className="plan-includes" aria-labelledby="account-includes">
          <h2 id="account-includes">Included with Everyday AI</h2>
          <ul>
            <li>
              <Link href="/methodology#claims">Social Impact Claims Code</Link>
            </li>
            <li>
              <Link href="/methodology#excellence">
                Social Impact Excellence
              </Link>
            </li>
            <li>
              <Link href="/methodology/impact-report-excellence">
                The Impact Design Review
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
              <p className="account-status">Coming soon</p>
              <h2 id="upgrades-title">
                Take a review <em>further.</em>
              </h2>
            </div>
            <p>
              Choose a deeper assessment for one report and one framework. Each
              upgrade is a one-off purchase. Your account stays free.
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
          <p className="account-status">Coming soon</p>
          <p>
            When purchases open, you’ll pay through Stripe. You can choose to
            save a card for next time, update it and view your receipts from
            here.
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
