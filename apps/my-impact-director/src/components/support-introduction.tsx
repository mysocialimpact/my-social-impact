import { supportTiers } from "@/lib/services";
import { ServiceContact } from "./service-contact";
export function SupportIntroduction() {
  return (
    <section
      id="human-support"
      data-chapter="Monthly support"
      className="support-introduction chapter-support"
      aria-labelledby="support-title"
    >
      <div className="campaign-width">
        <p className="chapter-label">Ongoing Impact Director support</p>
        <div className="support-intro-heading" data-reveal>
          <h2 id="support-title">
            Someone in your corner.
            <br />
            <em>All year round.</em>
          </h2>
          <div>
            <p>
              Experienced social impact professionals who get to know your
              organisation, check in regularly and help you make better
              decisions — with AI working behind the scenes.
            </p>
            <p>
              <strong>
                An ongoing relationship, with time to follow up on decisions and
                put them into practice.
              </strong>
            </p>
          </div>
        </div>
        <ol
          className="support-preview simple-pricing monthly-pricing"
          aria-label="Indicative ongoing support levels"
        >
          {supportTiers.map((t) => (
            <li
              id={t.id}
              key={t.id}
              className={t.id === "director" ? "director-tier" : ""}
            >
              <details>
                <summary>
                  <span>{t.name}</span>
                  <strong>
                    {t.id !== "bespoke" && <small>from </small>}
                    {t.price}{t.id === "bespoke" ? "+" : ""}
                  </strong>
                  <span>/ month</span>
                  <p>{t.summary}</p>
                  <span className="tier-expand">What’s included +</span>
                </summary>
                <div className="tier-description">
                  <p>{t.detail}</p>
                  <ServiceContact service={t.id} source="pricing">
                    Enquire about {t.name}
                  </ServiceContact>
                </div>
              </details>
            </li>
          ))}
        </ol>
        <div className="support-enquiry-line">
          <p className="pricing-qualification">
            Indicative starting prices. Human involvement, meeting frequency,
            deliverables and any board participation are agreed before
            engagement.
          </p>
          <ServiceContact service="human-director" source="pricing">
            Let’s talk about ongoing support
          </ServiceContact>
        </div>
      </div>
    </section>
  );
}
