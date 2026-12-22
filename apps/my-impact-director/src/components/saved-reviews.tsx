"use client";
import { ReportHelp } from "@/components/report-help";
import { CustomerError } from "@/components/customer-error";
import { RecentProjects } from "./workshop/RecentProjects";
import { PageHero } from "@/components/page-hero";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "./session";
import { ReportLibrary } from "./report-library";
import {
  bespokeSolutionsPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import { ExcellenceProgress } from "./excellence-progress";
import "./progress.css";
const destinations = [
  ["my-excellence", "Social Impact Excellence"],
  ["ai-journey", "AI & projects"],
  ["saved-reports", "Saved reports"],
] as const;
const marcus = "mailto:marcus@mysocialimpact.org";
function ProgressNavigation() {
  const [active, setActive] = useState<string>(destinations[0][0]);
  useEffect(() => {
    function update() {
      const boundary =
        (document.querySelector(".progress-links")?.getBoundingClientRect()
          .bottom ?? 0) + 40;
      const section = [...destinations].reverse().find(([id]) => {
        const target = document.getElementById(id);
        return target && target.getBoundingClientRect().top <= boundary;
      });
      setActive(section?.[0] || destinations[0][0]);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return (
    <nav className="progress-links" aria-label="My Progress sections">
      <div className="progress-wrap">
        {destinations.map(([id, label]) => (
          <a
            key={id}
            href={"#" + id}
            aria-current={active === id ? "location" : undefined}
          >
            {label}
          </a>
        ))}
        <a
          className="marcus-contact"
          href={marcus}
          aria-label="Email Marcus Warry"
          title="Email Marcus Warry"
        >
          <Image src="/brand/marcus-warry.jpg" width={42} height={42} alt="" />
          <span>Ask Marcus</span>
          <small>marcus@mysocialimpact.org</small>
        </a>
      </div>
    </nav>
  );
}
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
          <CustomerError message={sessionError} />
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
          <div className="progress-welcome">
            <small>
              {user.name?.trim()
                ? "Welcome, " + user.name.trim().split(/\s+/)[0]
                : "Your private workspace"}
            </small>
            <h1>
              My Progress<span>.</span>
            </h1>
            <p>Your personal workspace for making greater social impact.</p>
            <p>
              See where you stand, pick up where you left off and get help with
              your next step.
            </p>
          </div>
          <figure className="progress-portrait">
            <Image
              src="/brand/marcus-warry.jpg"
              width={1122}
              height={1402}
              sizes="(max-width: 650px) 45vw, 240px"
              alt="Marcus Warry"
              priority
            />
            <figcaption>
              <h2>We’re here to help.</h2>
              <strong>Marcus Warry</strong>
              <span>Chartered Accountant</span>
              <a href={marcus}>Email Marcus →</a>
            </figcaption>
          </figure>
        </div>
      </header>
      <ProgressNavigation />
      <ExcellenceProgress />
      <RecentProjects key={user.id} scope={user.id} organisation={user.organisation} />
      <ReportLibrary founder={user.founder} />
      <ReportHelp progress />
      <aside className="progress-wrap progress-services">
        <h2>One report. Three perspectives.</h2>
        <p>
          Your free Social Impact Excellence Snapshot stays in your history when
          you upgrade to Ultimate AI (£29). The first 50 eligible buyers also
          receive a 30-minute review with Marcus Warry ACA, normally £150. Book
          when all three Ultimate AI assessments are ready.
        </p>
        <Link href="/founding-50">Read and share the Founding 50 offer →</Link>
      </aside>
      <aside
        id="workspace-services"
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
