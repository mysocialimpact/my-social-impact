"use client";
import { PageHero } from "@/components/page-hero";
import Link from "next/link";
import { useSession } from "./session";
import { ReportLibrary } from "./report-library";
import { ExcellenceProgress } from "./excellence-progress";
import "./progress.css";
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
            My progress.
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
              Log in to My Progress →
            </Link>
          </div>
          <p className="fine-print">
            One account. All your reviews. Ready when you are.
          </p>
        </div>
      </PageHero>
    );
  return (
    <div className="my-progress" key={user.id}>
      <header className="progress-intro">
        <div className="progress-wrap">
          <div>
            <small>Private workspace{user.name && "  /  " + user.name}</small>
            <h1>
              My progress<span>.</span>
            </h1>
            <p>
              Track your progress, explore your results and take the next steps
              towards social impact excellence.
            </p>
          </div>
          <svg viewBox="0 0 360 140" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <path
                key={i}
                d={`M0 ${120 + i * 7} C110 ${120 + i * 7} 100 ${25 + i * 12} 194 ${56 + i * 8} S300 ${10 + i * 11} 360 ${10 + i * 11}`}
                fill="none"
                stroke={i === 0 ? "#ff602d" : "#506282"}
                strokeWidth={i === 0 ? 5 : 1.4}
              />
            ))}
            <circle
              cx="194"
              cy="56"
              r="9"
              fill="#ff602d"
              stroke="#10192d"
              strokeWidth="4"
            />
          </svg>
        </div>
      </header>
      <ReportLibrary founder={user.founder} />
      <ExcellenceProgress />
      <aside id="professional-support" className="progress-wrap">
        Need a second opinion?{" "}
        <Link href="/about#contact">Talk to an impact specialist →</Link>
      </aside>
    </div>
  );
}
