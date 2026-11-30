# Record My Impact Director receipts in MooBooks

## Work for the MooBooks project

Record all income from **MSI** and **The Ideas Shed** in the existing **THE IDEAS SHED LIMITED** company books (MooBooks business ID `ideas-shed`). The company income report includes both business lines. Show each line’s subtotal and include each income entry once in the company total.

Use the underlying order, invoice or booking to identify the business line. For My Impact Director, show **MSI** as the line and **My Impact Director** as the product on receipts, in the income filter and in exports. Display the assessment tier on report sales and identify voluntary support separately. For The Ideas Shed’s own sales, show **The Ideas Shed** as the line. Keep a receipt with ambiguous attribution in the company’s reconciliation queue until its source is confirmed.

## Stripe event destinations

For report fulfilment, configure the company’s live Stripe destination at `https://www.myimpactdirector.com/api/assessment-checkout/webhook`. The bare domain redirects. Subscribe to checkout.session.completed, checkout.session.expired, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, charge.refunded and charge.dispute.* events. Save this destination’s signing secret in the My Impact Director project. MooBooks uses its own destination and signing secret on the same merchant account.

## Stripe fields supplied by My Impact Director

New checkout reservations put the following fields on both the Checkout Session and its PaymentIntent. The PaymentIntent description starts with “MSI · My Impact Director”.

| Metadata | Report sale | Voluntary support |
| --- | --- | --- |
| business_line | MSI | MSI |
| product | my-impact-director | my-impact-director |
| income_stream | report_sale | voluntary_support |
| payment_type | mid_assessment | voluntary_support |
| source reference | assessment_order (UUID) | contribution_id (UUID) |
| assessment_tier | advanced, ultimate or human | absent |
| assessment_framework | claims, excellence or report | absent |

## Import and reconciliation

1. Use MooBooks’ verified Stripe event destination and configured merchant account. Verify the signature and re-read the current PaymentIntent, captured charge and balance transaction from the expected account. Other products and unrecognised metadata continue through existing workflows. Send ambiguous or conflicting evidence for reconciliation.
2. Import a receipt only for a succeeded PaymentIntent with a paid, captured GBP charge and a positive captured amount. Keep sandbox data in test storage. Attribute the actual amount collected in pence. For example, a £19 Advanced sale followed by a £10 upgrade to Ultimate gives £29 total receipts.
3. Use an atomic upsert keyed by merchant account, mode and PaymentIntent ID. Store the order or contribution ID and charge ID for audit. Concurrent events, replays and reconciliation runs must converge on one receipt. Use captured amounts and distinct Stripe balance transaction IDs for fees, refunds, disputes and reversals. Stripe payouts transfer funds from clearing to bank.
4. Distinguish receipts, fees, settlement and earned revenue in the accounting view. Follow the company's approved chart of accounts, VAT treatment and timing of recognition. Route unconfigured treatment through MooBooks’ review workflow.
5. Reconcile historical payments that lack MSI tags using the original order or contribution plus processor evidence. A shared merchant, bank payout or description alone cannot identify an MSI sale.

## Acceptance checks

In the sandbox, record a £19 MSI Advanced sale and a separate £40 sale backed by a The Ideas Shed invoice. Before fees, refunds or tax adjustments, the receipts view and export should show £19 for MSI, £40 for The Ideas Shed and £59 for THE IDEAS SHED LIMITED. Replay both events and verify the same totals.

Run isolated sandbox cases for Advanced, Ultimate after credit, voluntary support, duplicate and out-of-order events, a partial and full refund, a dispute and reversal, a payout, an unrelated Stripe payment and a wrong-account event. Confirm MSI totals and visible labels in the MooBooks income view and export. Demonstrate that sandbox data cannot enter the live books. Record the tested source revision, environment and evidence of an imported test receipt. No real charge is required.

## Human Intelligence consultations

The shared Shed merchant creates the £50 embedded GBP deposit checkout. Three calendars are checked before an opaque hold is placed. A paid session is read from Stripe before the hold becomes a Google Meet invitation. A conflicting appointment triggers an idempotent deposit refund.

The meeting order records the report, framework, deposit, eligible prior payments, founding discount and invoice balance separately. The existing financial order records only the £50 collected. A £149 consultation has £99 left to invoice. Under the eligible £99 founding offer the balance is £49. Previous payments reduce the remaining balance for the same report and framework.

Verified deposits enqueue booking and payment events atomically. The meeting worker sends them to the existing signed MooBooks company integration in order, preserving the booking reference, Stripe Checkout Session, PaymentIntent and event ID on retry. A full refund queues its own event. Inspect partial refunds and disputes against the processor record. Founder → Meetings and invoices marks delivered consultations ready for invoicing. Staff issue the balance in MooBooks under THE IDEAS SHED LIMITED. My Impact Director does not issue a second balance invoice. A deposit receipt, work still to invoice, and an issued invoice are separate accounting states.
