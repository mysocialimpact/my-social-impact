import { PageHero } from "@/components/page-hero";
import Link from "next/link";
export default function NotFound() {
  return (
    <PageHero>
      <div>
        <p className="eyebrow">Page not found</p>
        <h1>Let’s get you back on track.</h1>
      </div>
      <div>
        <p className="intro-copy">
          This page isn’t available. Your saved reviews are a good place to
          start.
        </p>
        <Link className="button primary" href="/reviews">
          My reviews →
        </Link>{" "}
        <a href="mailto:marcus@mysocialimpact.org">Email Marcus →</a>
      </div>
    </PageHero>
  );
}
