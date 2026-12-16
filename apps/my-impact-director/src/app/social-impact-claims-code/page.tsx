import type { Metadata } from "next";
import Link from "next/link";
import { claimsCode, excellence } from "@/lib/impact-frameworks";
import s from "../impact-frameworks.module.css";

export const metadata: Metadata = {
  title: claimsCode.name,
  description:
    "Make social impact claims your evidence can support. Explore the Code’s principles and a practical example of reach, outcomes and attribution.",
  alternates: { canonical: claimsCode.path },
};

const principles = [
  ["Evidence", "Check what happened, what changed and how you know."],
  [
    "Proportion",
    "Match the strength of the claim to the strength of the evidence.",
  ],
  ["Transparency", "Show the source, method, assumptions and limitations."],
  [
    "Balance",
    "Include mixed results, different experiences and unintended effects.",
  ],
  ["Learning", "Use the evidence to decide what to keep, change or test."],
];

const example = [
  [
    "Reach",
    "Attendance records show 120 people took part in employment workshops. That establishes participation.",
  ],
  [
    "Measured outcome",
    "Of 80 people who completed the same skills assessment before and after the workshops, 52 scored higher. That measures change for those 80.",
  ],
  [
    "Reported outcome",
    "Of 50 people who answered a follow-up survey, 18 said they had started paid work. Present that as self-reported and give the response count.",
  ],
  [
    "Unsupported attribution",
    "“Our workshops got 18 people into work” goes beyond the evidence. The survey cannot establish how much the workshops contributed or what would have happened anyway.",
  ],
];

export default function ClaimsCodePage() {
  return (
    <article className={`${s.page} ${s.framework}`}>
      <header className={s.hero}>
        <div className={s.frame}>
          <div>
            <p className={s.kicker}>An openly developed code</p>
            <h1>
              Social Impact <span>Claims Code.</span>
            </h1>
          </div>
          <p className={s.lead}>
            Make claims your evidence can support. Show readers what you know,
            how you know it and where there’s still uncertainty.
          </p>
        </div>
      </header>
      <section className={s.frame} aria-labelledby="evidence-limits">
        <p className={s.kicker}>
          Illustrative example · fictional organisation
        </p>
        <h2 id="evidence-limits">What can the evidence support?</h2>
        <p>
          An employment support charity wants to describe the difference its
          workshops made.
        </p>
        <ul className={s.ledger}>
          {example.map(([name, detail]) => (
            <li key={name}>
              <h3>{name}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={s.tint} aria-labelledby="principles">
        <div className={s.frame}>
          <h2 id="principles">Five principles for better claims.</h2>
          <ul className={s.ledger}>
            {principles.map(([name, detail]) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section
        className={`${s.frame} ${s.spread}`}
        aria-labelledby="foundations"
      >
        <div>
          <h2 id="foundations">What makes a claim trustworthy?</h2>
          <p>
            The Code starts from five commitments. They apply to a sentence in a
            report just as they do to a headline in a fundraising campaign.
          </p>
        </div>
        <ol className={s.step}>
          <li>
            <strong>Truth.</strong> Say what the evidence supports.
          </li>
          <li>
            <strong>Integrity.</strong> Apply the same standard to favourable
            and unfavourable findings.
          </li>
          <li>
            <strong>Honesty.</strong> Say what remains uncertain or unknown.
          </li>
          <li>
            <strong>Fairness.</strong> Represent credible differences in
            experiences and interpretations.
          </li>
          <li>
            <strong>Accountability.</strong> Be ready to explain and stand
            behind the claims you make.
          </li>
        </ol>
      </section>
      <section className={s.tint} aria-labelledby="apply-code">
        <div className={s.frame}>
          <h2 id="apply-code">Apply it to a claim.</h2>
          <ul className={s.ledger}>
            <li>
              <h3>Identify what you’re saying.</h3>
              <p>
                Is it about an activity, who participated, a change in people’s
                lives or what caused that change? Make the time period and
                population explicit.
              </p>
            </li>
            <li>
              <h3>Trace it to the source.</h3>
              <p>
                Record who collected the evidence, how and when. Check which
                experiences the source captures, who is missing and whether
                findings point in different directions.
              </p>
            </li>
            <li>
              <h3>Match the claim to the evidence.</h3>
              <p>
                Attendance records can show reach. Before-and-after measures can
                show change in those measured. A causal claim needs evidence
                that addresses what might have happened anyway and the
                contribution of other factors.
              </p>
            </li>
            <li>
              <h3>Work through the limits.</h3>
              <p>
                Put qualifications next to the result, including denominators
                and uncertainties. Keep a record of the evidence and decide what
                to test or improve next.
              </p>
            </li>
          </ul>
        </div>
      </section>
      <section
        className={`${s.frame} ${s.spread}`}
        aria-labelledby="worked-edit"
      >
        <h2 id="worked-edit">One sentence, two different claims.</h2>
        <div>
          <p>
            <strong>Before.</strong> “Our workshops got 18 people into work.”
          </p>
          <p>
            <strong>After.</strong> “Eighteen of the 50 people who answered our
            follow-up survey said they had started paid work.”
          </p>
          <p>
            The revised wording tells the reader who responded and how the
            outcome was recorded. A wider claim about all participants would
            need evidence about people who did not respond. To assess
            contribution, ask about the role of other support and what people
            think would have happened without the workshops.
          </p>
        </div>
      </section>
      <section className={s.tint} aria-labelledby="report-review">
        <div className={`${s.frame} ${s.spread}`}>
          <h2 id="report-review">How the Code powers report review.</h2>
          <div>
            <p>
              My Impact Director’s first digital job uses the Code to review
              material claims against evidence in a report. It checks questions
              such as whether sources are traceable, limitations are explained
              and stronger claims have stronger support.
            </p>
            <p>
              Bring a <strong>draft</strong> to spot claims you can qualify,
              support or rewrite before publishing. Bring a{" "}
              <strong>published report</strong> to see what readers can verify
              from the document and where your next report could give them
              better evidence. The review analyses the report and cites its
              pages. It cannot authenticate the records behind it.
            </p>
            <p>
              Impact teams can use the Code before publishing. Investors,
              funders and other readers can use the same principles to ask
              better questions about what the evidence supports.
            </p>
            <div className={s.actions}>
              <Link href="/impact-report-reviews#perspectives">
                Explore the report review service →
              </Link>
              <Link href="/for-funders">
                Using report reviews as a funder or investor
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className={s.frame} aria-labelledby="open-code">
        <h2 id="open-code">An open code for practice.</h2>
        <p>
          My Social Impact is developing the Code openly. It guides how to make
          and scrutinise claims. Use of the Code does not provide certification,
          independent verification or a guarantee that a claim is true.
        </p>
        <div className={s.actions}>
          <a className={s.primary} href={claimsCode.source}>
            Read the full Code and its development ↗
          </a>
          <Link href="/methodology#claims">
            How report reviews use the Code
          </Link>
          <a href={excellence.path}>{excellence.name}</a>
        </div>
      </section>
    </article>
  );
}
