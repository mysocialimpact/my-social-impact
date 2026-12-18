# Ultimate AI performance handover

This integration uses the saved-results fix at a8669a1. The only new retail choices are the free Excellence Snapshot and the £29 Ultimate AI bundle. Existing orders keep their engine and entitlements. The two 20261218 migrations are additive and have been exercised only on isolated PostgreSQL. Keep the separately paused founder run paused.

## What to reuse

Use the current Assessment Lab comparison, the saved results, and the existing direct OpenAI transport. The three-call experiment in the Lab proposes a parallel request per methodology. The worker implements that plan with the existing paid result shape and quality gates. The Lab's standalone prototype alone cannot publish an audited Design score.

The three lanes share extracted physical pages and numbered source passages. Each response uses rubric IDs as required keys, one judgement per key, and separate narrative and audit fields. Only invalid fields can reopen. A second attempt exhausts that methodology’s allowance. A transport failure also counts. Each verified perspective is readable independently. The full bundle still needs all three for fulfilment and sharing. Design uses all physical pages through 40 pages and the established required sample above that. Coverage remains visible.

## Validation and release

- No paid provider call was authorised for this integration. The database fixtures use synthetic replies, isolated payment events and a local session inbox.
- The test worker recorded three provider requests for a complete synthetic Ultimate bundle. A separate malformed passage ID fixture kept 19 valid judgements and requested only claims.1.1. A concurrent reservation test blocked overspending. No API credits are included in the cost model.
- Unchanged validation on the saved BoxWise data reproduced all three scores. The stored evidence covered 65 records with 64 numerical scores, 252 text references and 19 inspected design pages. The historical independent full-rubric reference scored 65. This replay does not assess new AI judgement or speed.
- The application reserves estimated uncached token costs before dispatch. Initial limits are $1 and three calls for Snapshot including OCR, $8 and six calls for Ultimate, with at most two calls per methodology. Estimated token costs are not invoices. Unknown usage retains the reservation. Check long documents, provider schema acceptance, latency and actual usage before production.
- For the next authorised live test, use one isolated Ultimate order for the same 36-page BoxWise PDF. Establish whether all three first responses pass, whether all 36 Design images are represented and whether the three-minute target is met. Compare each grade, citation and recommendation with the saved assessments, especially Claims. Do not repeat to improve timing or force a score. Record failed checks and stop. No other workstream should launch the same test.

Use an isolated validation database with the existing migrations and RUN_DATABASE_TESTS=1. Run the assessment-commerce-integration, compact, assessment-lab, founding-50, free-snapshot and snapshot-library tests with tsx and test concurrency one. Use scripts/qa-saved-result-links.mjs against a local build. Keep runtime deployment and production migrations together after acceptance.
