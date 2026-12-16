"use client";
import { RecentProjects } from "./workshop/RecentProjects";
import { PageHero } from "@/components/page-hero";
import Link from "next/link";
import { useSession } from "./session";
import { ReportLibrary } from "./report-library";
import {
  bespokeSolutionsPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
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
          <h1>My Impact Director</h1>
        </div>
        <div>
          <p className="welcome-lead">You’re not logged in yet.</p>
          <p>
            Log in to see your saved reports, maturity assessment and next
            steps.
          </p>
          <div className="welcome-actions">
            <Link href="/get-started" className="button primary">
              Get Started →
            </Link>
            <Link href="/login?next=%2Freviews" className="welcome-login">
              Log in to My Progress →
            </Link>
          </div>
          <p className="fine-print">
            Your impact. Your progress. Your next steps.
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
              My Impact Director<span>.</span>
            </h1>
            <p>Your impact. Your progress. Your next steps.</p>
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
      <RecentProjects key={user.id} scope={user.id} />
      <aside
        id="professional-support"
        className="progress-wrap progress-services"
      >
        <h2>What’s next?</h2>
        <ul>
          <li>
            <strong>Get regular impact support</strong>
            <Link href={ongoingSupportPath}>Explore Ongoing Support →</Link>
          </li>
          <li>
            <strong>Scope a tool or project</strong>
            <Link href={bespokeSolutionsPath + "#kickoff"}>
              Explore the £50 kickoff →
            </Link>
          </li>
          <li>
            <strong>Manage your account</strong>
            <Link href="/account">Profile, permissions and payments →</Link>
          </li>
        </ul>
      </aside>
    </div>
  );
}
