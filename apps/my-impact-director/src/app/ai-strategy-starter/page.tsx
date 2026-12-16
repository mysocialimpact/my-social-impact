import type { Metadata } from "next";
import Link from "next/link";
import { starterEnquiry } from "@/lib/impact-frameworks";
import { bespokeSolutionsPath } from "@/lib/service-journeys";
import s from "../impact-frameworks.module.css";

export const metadata: Metadata = {
  title: "Get started with AI strategy",
  description:
    "Explore a £50 starter to test what AI could do for one real impact workflow. Agree the scope and deliverable upfront.",
  alternates: { canonical: "/ai-strategy-starter" },
};

export default function GetStartedPage() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>AI strategy starter · £50</p>
            <h1>
              Get <span>started.</span>
            </h1>
          </div>
          <p className={s.lead}>
            Bring one real impact workflow. See how we think and what we can
            build through a small, practical first step.
          </p>
        </div>
      </header>
      <section
        className={`${s.frame} ${s.spread}`}
        aria-labelledby="starter-scope"
      >
        <h2 id="starter-scope">One workflow. One agreed output.</h2>
        <div>
          <p>
            Tell us where the work gets stuck and who needs to use the result.
            It might be turning feedback into questions for a team meeting or
            making an evidence check easier to repeat.
          </p>
          <p>
            We’ll agree what’s feasible for £50 before you decide to proceed.
            The first step could be a practical outline, a small prototype or an
            improvement to one part of the workflow.
          </p>
          <div className={s.actions}>
            <Link className={s.primary} href={starterEnquiry}>
              Enquire about the £50 starter
            </Link>
          </div>
          <p>
            The enquiry is free. For a specific build, explore{" "}
            <Link href={bespokeSolutionsPath}>
              starting a project with The Ideas Shed
            </Link>
            .
          </p>
        </div>
      </section>
    </article>
  );
}
