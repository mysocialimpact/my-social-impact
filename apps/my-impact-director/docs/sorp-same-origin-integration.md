# Charity review entry and durable provenance

## Current behaviour

SORP2026 PR #141 links new report users directly to the My Impact Director web
origin. MID PRs #64/#65 use a presentation marker only. It is not proof of
where a review was submitted. SORP's /charity-impact-reports/review/ is a
separate legacy workspace whose saved data must remain reachable; routing new
uploads there would not share MID processing, storage or grant resolution.

MID's Impact Design Review (framework `report`) uses the same ReviewLearning
progress component as the other two frameworks until results are available,
with different model phases. Completed saved results intentionally omit it.

## Attribution preparation in this branch

Run additive migration 025 before any release of the using code. Report and
chunked upload provenance remain nullable. A trusted server integration can
supply `sorp2026` or `my-impact-director`; upload finalisation copies the
recorded value and does not accept a client field. Initial report intake
sets the value; duplicate intake and retries do not overwrite it. Existing
flows with no trusted entry designation remain unattributed; do not infer
historical values from a referrer or query string. Classification and research
permission are independent.

The private Founder Impact page lists completed, eligible reports by channel,
one per canonical account + document hash. At least one score-bearing
completed assessment is required. When duplicates span channels, the
earliest eligible completed row by intake creation, then ID, receives the
single count. Raw upload and public snapshot definitions are untouched.

## Same-origin integration (not shipped by this migration)

- Reserve `/charity-impact-reports/workspace/` and child review/results/list
  routes on SORP. Keep the legacy path distinct and leave entry CTAs on their
  working path until the replacement can run end to end.
- Use SORP's authenticated server session. Its independent provider already
  requires verified email. The legacy account broker currently returns a
  signed-in profile but not explicit ownership verification; use a verified
  identity assertion from that broker or require proof using the existing
  shared account process before linking. Never map or merge a MID workspace on
  an email claim from an unverified account. Never derive MID founder status
  from a SORP role or include privileged mutation endpoints in the bridge.
- Build a narrow authenticated MID server-to-server contract for begin/part/
  finish/discard upload, confirm validated public report, start/poll/retry
  supported assessments and list/fetch owned private results. Bundle operation
  identity, audience and scope into a short-lived signed assertion from the
  trusted SORP backend and use exact issuing, expiry and operation checks.
  Keep the credential server-side, decline redirects, reserve per-account
  limits and allow no general MID paths or cookie passthrough. Ingestion
  assigns `sorp2026` internally on the trusted route. Standalone MID requires a
  distinct server-controlled intake designation after the legacy handoff
  is retired; arbitrary public fields must not override it.
- Share accessible presentation components where they do not assume MID
  root-relative URLs. Both products must use the same analysis, file, report
  and allowance records. Start/poll/report source and result reads must
  recheck access for the signed-in user. Keep PDF limits, consent and
  rate/storage limits. Adapt generated email returns and private download
  links to the original product; do not open an unauthenticated generic proxy.
- Verify two isolated fixture accounts, both intake mechanisms and all three
  frameworks including Design Review in-progress and results. Check same
  origin after sign-in, reload, retries, and saved-report return. Check
  unauthenticated and cross-account denial, old report access, duplicate
  intake and MID direct user flow, and reconcile the founder counts. Do not
  backfill channels or publish aggregate distinctions without provenance.
