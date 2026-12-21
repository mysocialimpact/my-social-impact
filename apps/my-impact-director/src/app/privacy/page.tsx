import { PageIntro } from "@/components/shell";
export default function Privacy() {
  return (
    <>
      <PageIntro
        label="Privacy notice · Version 3.5 · 20 December 2026"
        title="Your report stays yours."
      />
      <section className="section">
        <div className="content-prose">
          <p>
            My Impact Director is developed by My Social Impact and built by The
            Ideas Shed. Contact{" "}
            <a href="mailto:marcus@mysocialimpact.org">
              marcus@mysocialimpact.org
            </a>{" "}
            for privacy questions, access requests or deletion support.
          </p>
          <h2 id="challenge">The British and African Impact Challenges</h2>
          <p>
            When you upload through a Challenge, a random visit reference links
            page views and upload steps to a review. We count opens, return
            visits, comparisons, findings, upgrade and sharing clicks. We don’t
            see who you invite. We check the organisation and website in your
            report against our directory. If we can’t verify a match, you can
            add details after signing in. We keep the organisation, website
            domain, country, organisation types, campaign, methodology version,
            document fingerprint and report reference to check eligibility and
            prevent duplicates. The private campaign record is retained
            separately from your uploaded report. We link it to our business
            directory, outreach, purchases, confirmed meetings, feedback and
            processing costs to evaluate each campaign.
          </p>
          <p>
            If you choose to become a Christmas elf, we use your account or
            guest session to count you once. We give you random gift links for
            email, LinkedIn and copying. We record which option you use and
            whether a visit through that link leads to a new organisation
            completing its first challenge review. The links contain no names,
            scores or private review details. You can also share the public
            invitation without a referral link.
          </p>
          <p>
            We publish participation totals. When you enter the British
            Challenge, eligible verified scores automatically contribute to
            anonymous benchmarks. We never publish your individual results or
            identify you without permission. The African Challenge includes
            scores only if you tick its optional benchmarking box before
            uploading. Comparisons use groups of at least five verified results
            under the same methodology. The UK milestone also counts comparable
            authorised public reports and eligible UK reports with current
            research permission, excluding duplicate documents. We wait for 50
            comparable reviews before publishing UK Challenge averages. We keep
            the anonymous totals after reports expire. Earlier exclusions still
            apply. Contact us above to withdraw. Scores already anonymised
            cannot be separated from the totals.
          </p>
          <h2>Diagnostic Lite</h2>
          <p>
            We save your questionnaires and, with your agreement, your interview
            drafts, the answers used, transcript and editable notes in your
            account. OpenAI processes the selected pillar and conversation to
            choose questions and organise your words. We request no stored
            completions. Browser voice services may process audio under their
            own terms. We do not save recordings. Typing works throughout.
          </p>
          <p>
            We record usage, costs, failures and contact link activity. Your
            saved work remains accessible after a support agreement ends. You
            can share a completed interview and its answers with Marcus for
            professional review and revoke future access in My Progress. Contact
            us above for deletion or to withdraw consent. Please leave out
            sensitive or identifiable client information.
          </p>
          <h2 id="processing" data-chapter="Processing">
            What we process and why
          </h2>
          <p>
            If you supply a report stage or priorities, we store them with the
            report and send them to the assessment provider to focus your
            feedback. Please leave personal or sensitive details out of this
            note.
          </p>
          <p>
            You can upload a report and read a private preview before signing
            in. We use your account email for saving and report delivery. We
            process the report, extracted content, assessment findings and
            minimal processing records to deliver the review. An unguessable
            browser session protects your access. A report may contain
            information about other people. Only submit documents you are
            entitled to share for this purpose. Remove unnecessary personal or
            sensitive information first.
          </p>
          <p>
            Essential, secure cookies keep guest reviews available in the same
            browser for seven days. Optional email delivery sends a verification
            link valid for 30 minutes. Once you confirm your address, we
            associate it with your report and send the selected detailed
            assessment when it is ready. Delivery uses a background queue with
            retries. Sign in with Google, Apple or a verified email link to
            attach your guest review to your account. Opening a verified email
            link gives you a 30-day saved-review session. Previously completed
            combined reviews retain their existing access. Existing password
            accounts use the shared My Social Impact sign-in service. We do not
            store those passwords in this application. Existing saved email
            links remain valid. After you verify ownership of an email-link
            workspace, you can connect it to password login without losing
            reports. Password recovery resets your shared My Social Impact
            password. We do not add advertising trackers or subscribe you to
            marketing.
          </p>
          <p>
            Larger uploads are transferred in private parts to the same
            protected application database. Unfinished uploads expire after one
            hour and are deleted by the scheduled cleanup. Once your review is
            created, temporary parts are removed; your report follows the
            retention period below.
          </p>
          <h2 id="providers" data-chapter="Providers">
            Document processing and providers
          </h2>
          <p>
            The application is hosted on Vercel. Report files, extracted text
            and results are kept in a private Neon PostgreSQL database, separate
            from other product databases. The current database region is the
            United States.
          </p>
          <p>
            When you request a review, report content is sent directly to OpenAI
            for extraction and assessment. Response storage is disabled.
            OpenAI’s API data-retention controls for the configured organisation
            apply. Your saved review follows our retention periods below.
          </p>
          <p>
            If you provide a public report link, we check the website’s access
            rules and retrieve the linked document. For web pages, we capture a
            static copy of that page. We don’t sign in, follow chapter links or
            run the site’s scripts. We keep the copy under the same privacy and
            retention rules as an upload.
          </p>
          <p>
            Public report discovery sends the organisation name to an AI
            web-search service. It does not send an uploaded private document to
            web search. Accessible sources are retrieved only after checking
            public-network addresses and website access rules.
          </p>
          <p>
            Resend sends a private account link to your verified email address.
            A report stays private until you create a sharing link. Anyone with
            that link can read that assessment and its quoted evidence until you
            revoke it or the report expires. It does not grant access to your
            account or original upload.
          </p>
          <p>
            For published reports, the founding team can create a recipient
            invitation when it has permission to share the PDF and assessment.
            Anyone with the link can see a brief preview. Verifying the invited
            email address saves a separate copy of the PDF and review to that
            account under our usual retention arrangements. Revoking the
            invitation closes the preview and prevents new claims. Recipients
            can delete their saved copy.
          </p>
          <h2>Usage and security</h2>
          <p>
            We count daily totals for review starts, completions, first result
            views, methodology selections, snapshots, email verification and
            delivery, service contact-link clicks, browser sessions, enquiries
            and feedback. A local browser flag helps estimate returning
            sessions; it is not a visitor identifier. These aggregate counts
            contain no visitor identifiers. To enforce fair-use limits we store
            keyed, rotating hashes of network addresses, never raw network
            addresses in our application rate-limit records. Hosting providers
            may keep their own security logs. We retain the account reference,
            file fingerprint, assessment perspective and start date to recognise
            a previously used free snapshot, including after you delete its
            report. Removing the account removes this allowance record.
          </p>
          <p>
            For signed-in customers, we record report views, visible upgrade
            offers, selections, price requests, checkout and fulfilment. We
            record the placement, device category and a visit identifier. We
            link those events to the account, review and confirmed payment so
            the Founder can see where the process works or stalls. We retain
            processing amounts separately from report content to compare the
            costs of free and paid reviews.
          </p>
          <p>
            Clicking a professional-service contact or email link records
            interest, not proof that an email was sent. For a verified signed-in
            account we record the service interest with your account so the team
            can follow up. You may explicitly link a completed review; this
            records its reference, not permission to read its findings.
            Anonymous contact clicks are aggregate only. Email subjects never
            include report contents.
          </p>
          <h2 id="access" data-chapter="Access">
            Who can see your report
          </h2>
          <p>
            The verified founding team can see recorded review activity,
            including perspectives explored, upgrade options opened and
            completed purchases. To support customers, the team can keep private
            notes, contact dates and follow-up preferences alongside an account.
            Email drafts require a person to review and send them. Account
            deletion removes these follow-up records.
          </p>
          <p>
            Your uploads and assessments are private to the browser session that
            created them, your existing account, or an email recipient you
            explicitly choose. Knowing a review URL alone does not grant access.
            An email recipient who opens the private saving link can read and
            delete that review. Founder dashboards show operational metadata
            such as account, organisation, status and scores. Detailed quality
            inspection requires your optional consent or your explicit choice to
            share the linked review in a service enquiry. When you buy a Human
            Intelligence review, the assigned professional also needs access to
            the report to prepare and deliver your feedback. Each quality
            inspection records an audit reason. Infrastructure administrators
            may need restricted technical access to operate or secure the
            service.
          </p>
          <h2 id="research" data-chapter="Research">
            Optional aggregate research
          </h2>
          <p>
            Separately from the Challenge averages above, you can choose whether
            an individual report’s scores and broad organisation characteristics
            may contribute to anonymised research and sector benchmarks. This
            permission is separate from marketing and detailed report
            inspection. The free review is available either way. Withdrawal
            excludes the report from future analysis. Previously published,
            non-identifiable aggregates may remain.
          </p>
          <p>
            <a href="/account/research">Review your research permissions</a>
          </p>
          <h2 id="retention" data-chapter="Retention">
            Retention and deletion
          </h2>
          <p>
            Anonymous reports and assessments expire after seven days.
            Connecting your guest review to a verified account extends its
            retention to at least 180 days from that point. Reports uploaded
            through an existing signed-in account expire after 180 days. Expired
            reports cannot be accessed; a scheduled worker deletes their files
            and associated records. You can delete them sooner from the review
            page. Deletion also removes extracted pages and processing records.
            An enquiry may remain so the team can complete the conversation;
            deleting its report removes the assessment link.
          </p>
          <p>
            Account, enquiry, feedback and minimal security/audit records are
            retained for service administration. Contact us to request deletion
            or a copy, including closure of the existing shared account.
            Provider backups or recovery history may retain deleted information
            temporarily according to their retention policies; deletion from the
            active application is not a promise of instant removal from every
            backup.
          </p>
          <h2>Optional financial support</h2>
          <p>
            If you choose to contribute, Stripe handles your payment details. We
            do not collect or store card numbers. We keep a minimal contribution
            record: amount, currency, payment status, refunds, Stripe references
            and, where available, your account and the assessment you supported.
            A verified account email may be used for your payment receipt;
            otherwise Stripe asks for the receipt details it needs. Contributing
            does not subscribe you to marketing or share your report findings.
            Financial records may need to remain for accounting and payment
            reconciliation after a report is deleted; the report link is
            removed. Stripe’s privacy notice also applies to its handling of
            payments.
          </p>
          <p>
            <a href="https://stripe.com/privacy">
              Read Stripe’s privacy notice →
            </a>
          </p>
          <h2>Feedback</h2>
          <p>
            Feedback is private. We store your rating or comment, the page, and
            the time of submission. On an authorised report we may also record
            the review reference, framework, report score and stage,
            methodology, model, the finding you question and any upgrade
            consideration you choose to share. Feedback gives no additional
            access to the report. Please leave out personal or confidential
            details.
          </p>
          <p>
            We may send the comment and limited context to OpenAI to identify
            themes and draft a reply. A person reviews and approves replies. If
            you give permission, we use your email through our email delivery
            service to respond to this feedback. It is kept separate from
            marketing.
          </p>
          <h2 id="choices" data-chapter="Your choices">
            Enquiries and your choices
          </h2>
          <p>
            When you submit an enquiry, we use the name, email and message you
            provide to respond. Sharing the assessment is a separate choice. We
            do not publish your report or send it to another customer. You can
            request correction, access, deletion or restriction of your data,
            and raise a concern with the relevant data-protection authority.
          </p>
          <h2>Changes</h2>
          <p>
            We retain the privacy notice version accepted with each uploaded
            report. Material changes to processing or sharing will be explained
            before they apply.
          </p>
        </div>
      </section>
    </>
  );
}
