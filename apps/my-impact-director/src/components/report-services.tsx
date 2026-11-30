import {
  reportOffers,
  IDEAS_SHED_PROJECT,
  novemberOfferActive,
} from "@/lib/services";
import { ServiceContact } from "./service-contact";

export function DigitalOffer() {
  if (!novemberOfferActive())
    return (
      <p className="offer-terms">
        <a href={IDEAS_SHED_PROJECT}>
          Check The Ideas Shed’s current project offers →
        </a>
      </p>
    );
  return (
    <details className="digital-offer">
      <summary>
        Eligible charity, social enterprise, B Corp or startup? Starter projects
        from £250 with the 50% offer.
      </summary>
      <p>
        50% off the standard £500 agreed day project through 30 November 2026.
        Eligibility and code availability apply; charity, B Corp and
        social-enterprise places are limited to three per category each week,
        released Sundays at noon UK time. Offers cannot be combined. Scope must
        be agreed; larger work is quoted separately.
      </p>
      <a href={IDEAS_SHED_PROJECT}>
        Check live eligibility, availability and terms at The Ideas Shed →
      </a>
    </details>
  );
}
export function ReportServices() {
  return (
    <section
      id="report-services"
      data-chapter="Report services"
      className="report-services chapter-services"
      aria-labelledby="report-services-title"
    >
      <div className="campaign-width">
        <p className="chapter-label">Professional report services</p>
        <div className="report-services-heading" data-reveal>
          <h2 id="report-services-title">
            Put your findings <em>to work.</em>
          </h2>
          <p>
            Work with us on the changes your readers will notice, from clearer
            claims to a more accessible digital report.
          </p>
        </div>
        <ol className="report-offers">
          {reportOffers.map((offer, i) => (
            <li key={offer.service}>
              <span className="offer-number">0{i + 1}</span>
              <div>
                <h3>{offer.title}</h3>
                <p>{offer.copy}</p>
                {offer.service === "improvement" && <DigitalOffer />}
              </div>
              <div className="offer-action">
                <strong>{offer.price}</strong>
                <ServiceContact service={offer.service} source="pricing">
                  {offer.cta}
                </ServiceContact>
              </div>
            </li>
          ))}
        </ol>
        <p className="offer-terms">
          One-off projects. Indicative starting prices, with scope and price
          agreed before work starts. Start a conversation with Marcus — no login
          or lengthy form.
        </p>
      </div>
    </section>
  );
}
