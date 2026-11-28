"use client";
import { PageHero } from "@/components/page-hero";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <PageHero>
      <div>
        <h1>Something didn’t load.</h1>
      </div>
      <div>
        <p className="intro-copy">
          Please try again. Your saved reviews remain private.
        </p>
        <button className="button primary" onClick={reset}>
          Try again
        </button>
      </div>
    </PageHero>
  );
}
