"use client";
import { CustomerError } from "@/components/customer-error";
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
          <CustomerError message={error} />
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
            {logoutError && <CustomerError message={logoutError} />}
          </div>
        }
      >
        <div className="plan-title">
          <h1>
            My Impact Director <em>account.</em>
          </h1>
          <p>
            Manage your account and open My Progress to find your reports,
            organisational assessment and next steps.
          </p>
          <div className="plan-actions">
            <Link className="button primary" href="/reviews">
              Open My Progress
            </Link>
            <a className="account-text-link" href="#review-upgrades">
              Explore report upgrades
            </a>
            <Link href="/account/research">Research permissions</Link>
          </div>
        </div>
        <aside className="plan-includes" aria-labelledby="account-includes">
          <h2 id="account-includes">Your workspace</h2>
          <ul>
            <li>
              <Link href="/reviews#saved-reports">Saved reports</Link>
            </li>
            <li>
              <Link href="/reviews#my-excellence">My Impact Maturity</Link>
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
              Ultimate AI covers all three perspectives for £29 per report. Open
              earlier purchases in your saved reports.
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
