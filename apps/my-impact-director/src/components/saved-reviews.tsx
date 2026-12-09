"use client";
import { PageHero } from "@/components/page-hero";
import Link from "next/link";
import { useSession } from "./session";
import { ReportLibrary } from "./report-library";
import { ContextualOffers } from "./contextual-offers";
export function SavedReviews() {
  const { user, loading, error: sessionError } = useSession();
  if (loading)
    return (
      <section className="workspace-welcome">
        <div className="campaign-width">
          <p role="status">Opening your workspace…</p>
        </div>
      </section>
    );
  if (sessionError)
    return (
      <PageHero className="workspace-welcome">
        <div>
          <p className="eyebrow">YOUR PRIVATE WORKSPACE</p>
          <h1>
            We’ll get you
            <br />
            <em>back to work.</em>
          </h1>
        </div>
        <div>
          <p role="alert">{sessionError}</p>
          <button
            className="button primary"
            onClick={() =>
              window.dispatchEvent(new Event("mid-session-refresh"))
            }
          >
            Try opening my workspace again
          </button>
        </div>
      </PageHero>
    );
  if (!user || user.anonymous)
    return (
      <PageHero className="workspace-welcome">
        <div>
          <p className="eyebrow">YOUR PRIVATE WORKSPACE</p>
          <h1>
            My reports.
            <br />
            <em>Your next step.</em>
          </h1>
        </div>
        <div>
          <p className="welcome-lead">You’re not logged in yet.</p>
          <p>
            New here? Bring a draft or a finished report for your first free
            review. Already registered? Log in to find your reports, check
            progress and pick up where you left off.
          </p>
          <div className="welcome-actions">
            <Link href="/review" className="button primary">
              Start your first free review →
            </Link>
            <Link href="/login?next=%2Freviews" className="welcome-login">
              Log in to My Reports →
            </Link>
          </div>
          <p className="fine-print">
            One account. All your reviews. Ready when you are.
          </p>
        </div>
      </PageHero>
    );
  return (
    <>
      <ReportLibrary key={user.id} founder={user.founder} />
      <div className="workspace-professional campaign-width">
        <ContextualOffers framework="report" />
      </div>
    </>
  );
}
