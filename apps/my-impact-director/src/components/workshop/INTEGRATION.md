# We Build

The customer interface here adapts The Ideas Shed’s [Pinky and ProjectBooking clients](https://github.com/mysocialimpact/the-ideas-shed-website/tree/7bbecef701da58c8b3a073b6aadbc6f270d68950/components). Keep the UK terms, display constants, slot formatting, microphone recorder, voice worklet and embedded payment client aligned with their source. This is a first-party UI because the original websites deploy separately, their components depend on different navigation and region providers, and the private session cookies require same-site use.

The allowlist in `src/app/api/we-build/[service]/[action]/route.ts` is the entire server boundary. The partner code at [a4a2bb3](https://github.com/mysocialimpact/the-ideas-shed-website/commit/a4a2bb38ee685ffa8e8ed6abdab3137c258bd2e6) recognises a public partner label for impact context, the location of emailed copies and a fixed bank return URL. The label conveys no permission. The original service validates each turn, derives the brief and enforces the quoted price, payment, consent and calendar rules. Review evidence is never sent automatically. UK project deposits are distinct from MID’s assessment and consultation products.

## Privacy and recovery

* Only two opaque, HTTP-only partner cookies are reissued for the workshop path. They are scoped to the current MID account or to a guest browser. Conversations last up to 24 hours. Deleting one has no effect on copies already shared.
* A customer copy requires consent and expires in seven days. A human review request records the brief and conversation for the team in the existing private desk for 30 days. In Details, the visitor sees an editable preview of the opening idea or the completed brief. It stays private by default. The visitor can attach just the edited summary as the booking note or explicitly include the full brief and conversation.
* Opening We Build checks for an existing scoped conversation before creating one. The tab can reuse an email supplied for a copy or review for up to 24 hours. A trip from Details to Pinky saves the booking draft in the same tab for 30 minutes. Reopening it checks the time against current availability. Neither a chat transcript nor a sharing preference is saved in the draft.
* Pending reservations use the original tab recovery mechanism. Confirmed booking references appear in My Progress for up to 30 days on the same browser. The service checks ownership before returning meeting details. No database of duplicated conversations is maintained here.
* The service's original network and spend limits still apply. Traffic from a shared deployment egress can share an allowance. Never forward unverified network headers or use the public partner label to raise limits.

## Acceptance

Under the [website development standard](https://www.theideasshed.com/how-to-build-an-app#website-development-standard), the opening idea and three accepted follow-ups must produce one reviewable brief with all four exchanges after reload. A separate affirmative action must be required before human review or attaching that conversation to a booking. The same booking must reopen after a reload and after an issuer return, with one deposit, the original quote and a confirmed meeting only after payment and calendar verification.

Run `npx tsx --test tests/workshop.test.ts` from the MID app and the partner's `node --test tests/pinky-*.test.mjs tests/project-*.test.mjs tests/booking-concierge.test.mjs` from the Shed checkout. Use an isolated database and offline AI, mail, Stripe and calendar transports for any end-to-end reservation. No test credentials, booking bypass or live fixture routes are shipped.

## AI readiness and the working cycle

The Ideas Shed revision a4a2bb3 supplies lib/ai-ready/content.ts (readiness.ts), lib/how-we-work-stages.ts (stages.ts) and the original PremiumWorkingLoop artwork (public/pinky/loop.webp). Keep ratings, optional questions, boundaries, interpretation and recommendations aligned with that source. The free snapshot runs entirely in the browser. The visitor can print their notes on completion. Signed-in drafts and dated scores are saved on the account. The first load imports this profile’s earlier browser history and any draft where the account has none. Guest progress is saved in the browser. Visitors can clear saved drafts and results from the assessment. They are independent of report and maturity records.

The free discussion uses the existing intro appointment. The partner’s separate paid AI review and emailed reports use a different service and are not offered by this integration.

## My Progress and We Build, December 2026

Signed-in bookings now use a domain-separated server-only HMAC of the authenticated account ID as the partner owner token. Preserve the AUTH_SECRET across deployments. Plan an owner migration before rotating it. The browser never receives this capability. The existing partner service authenticates the history operation using MID_SHED_SERVICE_KEY and filters by the owner hash. Payment and meeting changes are read directly from the original bookings. There is no second booking ledger. Never link by contact email. Original browser-scoped references retain a fallback for session lookup and cancellation. Guest history remains on the booking browser. Chat and private unshared notes are not transferred to an account. Only text attached to the booking is shown after the Pinky session ends. Confirmed appointment changes are requests to Marcus, not automatic cancellations.

The two-site release requires the Ideas Shed service at 576c4cc or later. The project list displays the latest 50 reservations, including terminal states. All project screen assets were captured from public sites in December 2026. BigUp Discover and demo notes come from the public preview with API writes blocked. Demo interactions update component state only.

For the [website standard](https://www.theideasshed.com/how-to-build-an-app#website-development-standard) and [software standard](https://www.theideasshed.com/how-to-build-an-app#software-development-standard), verify one reservation through failed payment loading, an issuer return and calendar confirmation, an isolated account history and 21 ratings with a reload. Run the focused workshop and return-path tests and run node scripts/qa-we-build.mjs against local port 3459. The latter uses browser fixtures for provider and account responses and never submits a payment.
