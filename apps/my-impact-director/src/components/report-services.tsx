import { reportOffers } from "@/lib/services";
import { ServiceContact } from "./service-contact";
import { TalkToMarcus } from "./report-help";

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
              </div>
              <div className="offer-action">
                <strong>{offer.price}</strong>
                {offer.service === "discussion" ? (
                  <ServiceContact service={offer.service} source="pricing">
                    {offer.cta}
                  </ServiceContact>
                ) : (
                  <TalkToMarcus
                    topic={
                      offer.service === "preparation" ? "creation" : "digital"
                    }
                  />
                )}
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
