"use client";
import { designReviewPath, ongoingSupportPath } from "@/lib/service-journeys";
import { useSession } from "./session";
import { ServiceContact } from "./service-contact";
import {
  reportOffers,
  serviceMailto,
  MARCUS_EMAIL,
  supportTiers,
} from "@/lib/services";
import { DigitalOffer } from "./report-services";
import { identity } from "@/lib/publication";
import type { Framework } from "@/lib/rubric";
export function ContextualOffers({
  framework,
  reviewId,
  showPortrait = true,
}: {
  framework: Framework;
  reviewId?: string;
  showPortrait?: boolean;
}) {
  const { user } = useSession();
  const link = {
    reviewId,
    canLinkReview: !!reviewId && !!user?.emailVerified && !user.anonymous,
    source: "review" as const,
  };
  if (!showPortrait)
    return (
      <section
        id="professional-support"
        data-chapter="Human help"
        className="report-human-note"
      >
        <h2>{identity[framework].invitation}</h2>
        <p>
          Discuss these findings with Marcus Warry ACA in a prepared
          professional consultation.
        </p>
        <a
          href={
            reviewId ? "/book?review=" + encodeURIComponent(reviewId) : "/book"
          }
        >
          Book a report consultation
        </a>
        <a href="/impact-report-reviews#report-production">
          Explore professional report services
        </a>
      </section>
    );
  return (
    <section
      className="pub-human contextual-offers"
      id="professional-support"
      data-chapter="Human help"
    >
      <div className="pub-person">
        <img src="/brand/marcus-warry.jpg" alt="Marcus Warry ACA" />
        <div>
          <h2>{identity[framework].headline}</h2>
          <p className="pub-invite">{identity[framework].invitation}</p>
          <strong>Marcus Warry ACA</strong>
          <p>
            Co-founder, My Social Impact
            <br />
            Chartered Accountant · Social Impact Consultant
          </p>
          <a href={serviceMailto("discussion")}>{MARCUS_EMAIL}</a>
        </div>
      </div>

      <div className="pub-offers">
        {reportOffers.map((o) => (
          <article key={o.service}>
            <b>{o.price}</b>
            <h3>{o.title}</h3>
            <p>{o.copy}</p>
            {o.service === "improvement" && (
              <>
                <p><a href={designReviewPath + "#purpose-works"}>Purpose Works</a> brings creative judgement. The Ideas Shed helps turn digital ideas into working reports.</p>
                <DigitalOffer />
              </>
            )}
            <ServiceContact {...link} service={o.service}>
              {o.service === "discussion"
                ? "Book a professional consultation"
                : o.service === "preparation"
                  ? "Let’s make my next report"
                  : o.cta}
            </ServiceContact>
          </article>
        ))}
      </div>
      <div className="pub-ongoing">
        <h3>Someone in your corner. All year round.</h3>
        <p>
          Regular conversations, evidence review and strategic advice. Monthly
          support from {supportTiers[0].price}.
        </p>
        <a href={ongoingSupportPath}>Explore ongoing support →</a>
        <ServiceContact {...link} service="supported">Talk about ongoing support</ServiceContact>
      </div>
    </section>
  );
}
