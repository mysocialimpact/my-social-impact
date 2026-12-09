import Image from "next/image";
import Link from "next/link";

export function Contact() {
  return (
    <section
      className="human-contact purpose-contact"
      id="contact"
      data-chapter="Our people"
      aria-labelledby="contact-title"
    >
      <div className="campaign-width purpose-composition">
        <div className="purpose-heading" data-reveal>
          <p className="chapter-label">Our people</p>
          <h2 id="contact-title">
            Why you can <em>trust us.</em>
          </h2>
          <p>
            Your report is scored against the evidence it contains. The same
            criteria apply whether it is a first draft or a published report.
            Each digital review shows the reasoning behind the findings.
          </p>
        </div>
        <figure className="marcus-portrait">
          <Image
            src="/brand/marcus-warry.jpg"
            width={1122}
            height={1402}
            alt="Marcus Warry, co-founder of My Social Impact"
            sizes="(max-width: 700px) 90vw, 32vw"
          />
          <figcaption>
            Marcus Warry ACA · Co-founder, My Social Impact
          </figcaption>
        </figure>
        <div className="marcus-introduction">
          <h3>Meet the founders</h3>
          <p>
            Marcus Warry ACA brings experience in accounting and impact
            reporting. Dr Chris Arnold brings creative strategy and insight into
            how people read and respond.
          </p>
          <Link className="button primary" href="/about">
            About Marcus and Chris
          </Link>
          <p>
            <Link className="text-link" href="/methodology">
              Explore the methodology
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
