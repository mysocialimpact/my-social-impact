import Image from "next/image";
import { challengePath, campaignName, offer } from "@/lib/challenge";
import { benchmark } from "@/lib/challenge-store";
import { Dashboard } from "./dashboard";
import s from "./style.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: campaignName,
  description:
    "Five minutes. Everyone wins. A free Social Impact Excellence review for every UK B Corp. Help build an open benchmark for better impact reporting.",
  alternates: { canonical: challengePath },
};
const join = (
  <a className={s.join} href="/review?from=gbic">
    Join the challenge <span aria-hidden>→</span>
  </a>
);
export default async function Challenge() {
  const festive =
    process.env.GBIC_FESTIVE !== "off" &&
    Date.now() < Date.parse("2027-01-06T00:00:00Z");
  const data = await benchmark().catch(() => null);
  return (
    <article className={s.page}>
      <header className={s.hero}>
        <div>
          <div className={s.label}>An invitation to every UK B Corp</div>
          <h1>
            The Great British
            <br />
            <em>Impact Challenge</em>
          </h1>
          <h2>Five minutes. Everyone wins.</h2>
          <p>
            Get a free Social Impact Excellence review of your impact report.
            Help build a UK benchmark, one B Corp at a time.
          </p>
          <div className={s.actions}>
            {join}
            <a href="#benchmark">See live progress ↓</a>
          </div>
        </div>
        {festive ? (
          <figure>
            <Image
              priority
              src="/father-christmas.webp"
              alt="Father Christmas winks and presents a gift-wrapped impact report."
              width={1254}
              height={1254}
              sizes="(max-width:760px) 72vw, 38vw"
            />
            <figcaption>“I’ve checked it twice.”</figcaption>
          </figure>
        ) : (
          <aside>
            <strong>3,000</strong> UK B Corps. One shared ambition.
          </aside>
        )}
      </header>
      <Dashboard initial={data} />
      <section className={s.story}>
        <div>
          <div className={s.label}>For you</div>
          <h2>
            What’s working?
            <br />
            <em>What’s missing?</em>
          </h2>
          <p>
            Upload your PDF for a private AI review. See what your evidence
            supports, where your reporting could improve and how you compare
            with other participants.
          </p>
        </div>
        <div>
          <div className={s.label}>For everyone</div>
          <h2>
            Better reporting
            <br />
            <em>starts together.</em>
          </h2>
          <p>
            Throughout 2027 we’ll share open insights into how UK B Corps
            define, measure, manage and report social impact.{" "}
            {festive
              ? "Joining before the end of 2026 helps us meet our social impact goals under"
              : "This work supports"}{" "}
            SDG 17, Partnerships for the Goals.
          </p>
        </div>
      </section>
      <section className={s.gift}>
        <div>
          <h2>
            {festive
              ? "A little extra Christmas present…"
              : "Half an hour with Marcus."}
          </h2>
          <p>
            {offer} No purchase needed. This is separate from the{" "}
            <a href="/founding-50">paid Founding 50 offer</a>.
          </p>
          <p>
            Only anonymised averages are public. We count one review per
            organisation, in the order UK B Corp eligibility is confirmed. Your
            report and score stay private unless you choose to share them.
          </p>
        </div>
        {join}
      </section>
      <p className={s.note}>
        An independent My Impact Director initiative. No affiliation with or
        endorsement by B Lab.
      </p>
    </article>
  );
}
