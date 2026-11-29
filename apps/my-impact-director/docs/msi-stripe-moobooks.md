# Record My Impact Director receipts in MooBooks

## Work for the MooBooks project

Implement the MSI import in MooBooks’ existing Stripe integration for THE IDEAS SHED LIMITED. Show the business line as **MSI** and product as **My Impact Director** on each receipt, in the income filter and in exports. Display the assessment tier on report sales. Keep voluntary support separately identifiable. Reuse the existing accounting review and reconciliation workflow.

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

Run isolated sandbox cases for Advanced, Ultimate after credit, voluntary support, duplicate and out-of-order events, a partial and full refund, a dispute and reversal, a payout, an unrelated Stripe payment and a wrong-account event. Confirm MSI totals and visible labels in the MooBooks income view and export. Demonstrate that sandbox data cannot enter the live books. Record the tested source revision, environment and evidence of an imported test receipt. No real charge is required.
