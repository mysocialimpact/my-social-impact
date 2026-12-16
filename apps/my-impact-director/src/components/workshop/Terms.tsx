// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
import { TERMS_VERSION, UK_PROJECT_TERMS as offer } from "./project-rules";
export function Terms() {
  return (
    <>
      <p>THE IDEAS SHED · VERSION {TERMS_VERSION}</p>
      <h3>Project in a Day terms</h3>
      <p>
        These are working service terms, not independently reviewed or legally
        approved terms. Please ask The Ideas Shed about anything unclear before
        booking. Your statutory rights are unaffected.
      </p>
      <h4>Our agreement</h4>
      <p>
        Your agreement is with The Ideas Shed, and Marcus is your project lead.
        We agree the scope, deliverables, required materials and any third-party
        services in writing at the kickoff meeting. Examples on our site are
        possibilities rather than fixed packages. If we cannot agree a suitable
        scope, we will refund your deposit before production starts.
      </p>
      <h4>Price and promotions</h4>
      <p>
        {offer.prices} {offer.eligibility}
      </p>
      <p>
        {offer.invitations} The November 2026 category campaign has ended.
        Prices already agreed with customers still apply. Ten kickoff
        appointments are bookable per week.
      </p>
      <h4>Two payments</h4>
      <p>
        {offer.satisfaction} That leaves {offer.standardBalance} at the standard
        price, or {offer.discountedBalance} at the eligible price. We provide a
        payment link once you approve the work. Stripe supplies receipts. Free
        10-minute introductory chats require no payment. Your statutory rights
        are unaffected.
      </p>
      <h4>Timing and feedback</h4>
      <p>{offer.workingTogether}</p>
      <h4>Domains, hosting and external services</h4>
      <p>
        Domain selection advice is included, and you may use an existing domain.
        Registration, hosting, subscriptions and other third-party costs are
        charged separately at cost, with your approval. We explain ongoing
        obligations before committing you. You own and control accounts we
        arrange in your name.
      </p>
      <h4>Ownership and handover</h4>
      <p>
        On full payment, we transfer the rights we own in the bespoke
        deliverables agreed for your project and provide the agreed files,
        source or account handover. Pre-existing tools, open-source software,
        fonts, stock assets and third-party services retain their original
        licences. We identify relevant restrictions. You confirm you have
        permission to use supplied materials. AI-assisted work may include
        material whose exclusivity or copyright protection cannot be guaranteed.
      </p>
      <h4>Cancellation and refunds</h4>
      <p>
        Email{" "}
        <a href="mailto:marcus@theideasshed.com">marcus@theideasshed.com</a> to
        cancel or reschedule. Consumers booking at a distance generally have 14
        days from entering the service contract to cancel without giving a
        reason. We request separate explicit consent before starting within that
        period.
      </p>
      <p>
        If you request an early start and cancel after work begins, a
        proportionate amount for services actually supplied may be due. Your
        right to cancel ends when the service has been fully performed with your
        prior express consent and acknowledgement. The deposit is not
        automatically non-refundable. Any refund reflects applicable law and
        work properly supplied; where a refund is due, we process it without
        undue delay and within the applicable statutory period.
      </p>
      <p>
        After the statutory period, please contact The Ideas Shed promptly. We
        will agree a fair charge for work already done and refund any unused
        payment. If we cancel before providing the agreed work, we refund
        payments for services not supplied. If a paid calendar slot becomes
        unavailable before confirmation, we initiate a refund rather than
        double-booking.
      </p>
      <h4>Your consumer rights</h4>
      <p>
        Where UK consumer law applies, services must be supplied with reasonable
        care and skill. Nothing here excludes statutory remedies, including
        repeat performance or a price reduction where applicable. No term
        removes rights that cannot lawfully be excluded.{" "}
        <a
          href="https://www.gov.uk/online-and-distance-selling-for-businesses"
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the UK government’s distance-selling guidance.
        </a>
      </p>
      <h4>Cancellation form</h4>
      <p>
        You may email: “I give notice that I cancel my contract for Project in a
        Day. Name: __. Booking date/reference: __. Email/address: __. Date: __.”
        You can also cancel using any other clear statement.
      </p>
      <h4>Your brief and personal information</h4>
      <p>
        We use your name, email, brief and attachments to scope, deliver and
        administer your project. Briefs and files are private and associated
        with your booking. Google processes meeting information, Stripe
        processes payments, and our hosting/database providers store necessary
        records. We do not make your files publicly accessible or use them to
        train a chatbot. Avoid sending passwords or sensitive personal
        information. Contact The Ideas Shed to request access or deletion;
        necessary accounting and legal records may be retained.
      </p>
    </>
  );
}
