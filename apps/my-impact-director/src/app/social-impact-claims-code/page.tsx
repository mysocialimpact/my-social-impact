import type { Metadata } from "next";
import Image from "next/image";
import { Arrow } from "@/components/icons";
import { claimsCode } from "@/lib/impact-frameworks";
import { Challenge } from "./challenge";
import s from "./code.module.css";

export const metadata: Metadata = {
  title: claimsCode.name,
  description:
    "Try the five principles of the Social Impact Claims Code on a fictional claim, then get a free assessment of your own impact report.",
  alternates: { canonical: claimsCode.path },
};

const audiences = [
  [
    "Charities",
    "Make a fundraising claim you can stand behind.",
    "M3 17h4l3-2h5a2 2 0 0 1 0 4h-4m5-1 5-3a2 2 0 0 1 2 3l-7 5h-6l-4-2H3z M13 12 8 7a3.5 3.5 0 1 1 5-5 3.5 3.5 0 1 1 5 5z",
  ],
  [
    "NGOs",
    "Explain what changed and what your programme contributed.",
    "M23 12a11 11 0 1 1-22 0 11 11 0 1 1 22 0ZM1 12h22M12 1c-7 6-7 16 0 22 7-6 7-16 0-22Z",
  ],
  [
    "Social enterprises",
    "Show what changed for the people you set out to support.",
    "M12 23v-8C12 6 17 3 23 3c0 8-4 12-11 12Zm0 4C5 19 1 15 1 8c7 0 11 4 11 11Zm0-4 5-6m-5 10-5-5",
  ],
  [
    "B Corps",
    "Back up the claims in your impact reporting.",
    "M22 11a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM3 24h18M9 5.5h4a2.7 2.7 0 1 1 0 5.4H9m0-5.4v11h4a2.8 2.8 0 1 0 0-5.6",
  ],
  [
    "Corporates and brands",
    "Substantiate a claim before it goes into a campaign.",
    "M1 23h22M3 23V2h12v21m0-14h6v14M7 7h.4m3.5 0h.3M7 11h.4m3.5 0h.3M7 15h.4m3.5 0h.3M8 23v-4h2v4",
  ],
  [
    "Funders and investors",
    "Test what the evidence supports before making a decision.",
    "M3 23v-6m6 6V13m6 10v-7m6 7V9M2 12l7-7 5 4 8-8m-7 0h7v7",
  ],
];

function AssessmentLink() {
  return (
    <a
      className={s.primary}
      href="https://www.myimpactdirector.com/impact-report-reviews#upload"
    >
      Get a free assessment <Arrow />
    </a>
  );
}

export default function ClaimsCodePage() {
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div className={s.frame}>
          <figure className={s.collage}>
            <Image
              className={s.lens}
              src="/brand/claims-lens.webp"
              width={1254}
              height={1254}
              preload
              unoptimized
              alt=""
            />
            <figcaption>
              <Image
                src="/brand/claims-code.png"
                alt={claimsCode.name}
                width={1078}
                height={1090}
                sizes="(max-width: 720px) 155px, 255px"
                preload
              />
              Developed by <strong>My Social Impact</strong>
            </figcaption>
          </figure>
          <h1>
            Make the strongest claim the evidence allows.{" "}
            <span>
              No stronger.
              <svg
                aria-hidden="true"
                viewBox="0 0 370 25"
                preserveAspectRatio="none"
              >
                <path d="M2 17Q96 -4 242 3Q310 6 369 15L357 16L363 19Q208 0 9 22L14 19Z M49 24Q196 2 335 18Q193 10 49 24" />
              </svg>
            </span>
          </h1>
          <div className={s.copy}>
            <p>
              The UK Competition and Markets Authority’s{" "}
              <a href="https://www.gov.uk/government/publications/green-claims-code-making-environmental-claims?utm_source=chatgpt.com">
                Green Claims Code
              </a>{" "}
              gave organisations a clear reference point for making
              environmental claims. That inspired us to create a practical
              benchmark for making and evaluating claims about social impact.
            </p>
            <p>
              The Social Impact Claims Code sets out five principles for claims
              people can trust. It’s also what we use at My Impact Director to
              assess the claims in your impact report.
            </p>
          </div>
          <div className={s.actions}>
            <AssessmentLink />
            <a className={s.secondary} href="#try-the-code">
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M5 2 18 10 5 18Z" />
              </svg>
              Try the Code
            </a>
          </div>
        </div>
      </header>

      <section className={s.audience} aria-labelledby="audience">
        <div className={s.frame}>
          <h2 id="audience">
            Who it’s for<span>.</span>
          </h2>
          <div className={s.tiles}>
            {audiences.map(([name, use, icon]) => (
              <details key={name}>
                <summary>
                  <svg
                    aria-hidden="true"
                    viewBox="-1 -1 26 26"
                    width="32"
                    height="32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={icon} />
                  </svg>
                  {name}
                </summary>
                <p>{use}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Challenge />

      <section className={s.values}>
        <div className={s.frame}>
          <h2>
            Honesty is the best policy<span>.</span>
          </h2>
          <p>
            Say what you know, be open about what’s uncertain, represent
            people’s experiences fairly and stand behind what you publish.
          </p>
          <strong>
            Truth <span>·</span> Integrity <span>·</span> Honesty <span>·</span>{" "}
            Fairness <span>·</span> Accountability
          </strong>
        </div>
      </section>

      <section className={s.assessment}>
        <div className={s.frame}>
          <div>
            <h2>Get a free Social Impact Claims Code assessment.</h2>
            <AssessmentLink />
          </div>
          <div>
            <p>
              My Impact Director uses the Code to assess the claims in your
              impact report. The assessment shows which claims are supported by
              evidence in the report, where readers need more context, and where
              stronger evidence or clearer wording would help. Use it on a draft
              before you publish or on an existing report to see how it holds
              up.
            </p>
            <p>
              Upload your PDF and choose{" "}
              <strong>Social Impact Claims Code</strong> as your one free
              perspective. Preview your AI assessment before signing in. A free
              account opens and saves the full findings for that perspective.
            </p>
            <small>
              The assessment uses only the evidence in your report. It can’t
              verify the underlying records.
            </small>
          </div>
        </div>
      </section>

      <section className={s.review}>
        <div className={s.frame}>
          <div>
            <span className={s.status}>In development</span>
            <h2>Independent review of impact claims</h2>
          </div>
          <div>
            <p>
              Marcus Warry, a Chartered Accountant and co-founder of My Social
              Impact, is developing an audit approach for impact claims and
              impact reports. It will examine the evidence behind important
              claims and give funders and investors a clearer basis for deciding
              how much confidence to place in them.
            </p>
            <p>
              If you’d like to try the approach when it’s ready, email Marcus to
              register your interest.
            </p>
            <a href="mailto:marcus@mysocialimpact.org?subject=Impact%20claims%20audit%20pilot">
              marcus@mysocialimpact.org <Arrow diagonal />
            </a>
          </div>
        </div>
      </section>
      <div className={s.close}>
        <div className={s.frame}>
          <p>
            My Social Impact is developing the Code openly. You can challenge
            the principles, share examples and help improve the guidance.
          </p>
          <a href={claimsCode.source}>
            Read the full Code on My Social Impact <Arrow diagonal />
          </a>
        </div>
      </div>
    </article>
  );
}
