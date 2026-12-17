# Diagnostic Lite | release notes, 17 December 2026

## Release decision

The local production build is ready for a supervised pilot with synthetic data. The new flow has not been deployed. No changes were made to live data, billing or subscriber access. Keep the public release on hold until the provider and device trials, agreement policy and data processing review below. The requested 6.3 High implementation model was unavailable in this session. The product uses its own configured inference model.

## Entry and progression

The homepage keeps report assessment as its entry point. My Progress at `/reviews` distinguishes what a report communicates from how an organisation manages impact. Its navigation links to Snapshot, Diagnostic Lite and My Reports, and retains a photo and direct contact for Marcus Warry. Existing facilitated Purpose and Data work and locked assessment history remain separate.

1. **Snapshot.** Members can start, save, resume and view their subjective 25-rating profile. The result links to `/reviews#diagnostic`.
2. **Diagnostic Lite.** All five pillars are free. Purpose is suggested. A user may enter directly or after Snapshot. Completing one pillar unlocks its interview. Existing impact teams can bring a specific question to Marcus. People without a dedicated lead can start with one example and ask for a standalone light-touch review. The enquiry uses the existing inbox and attaches no answers.
3. **Diagnostic Deep Dive.** Marcus and the team explore evidence, differing perspectives and organisational constraints. Lite participation is optional.
4. **Blueprint.** Professionals use findings to recommend changes tailored to resources, context and ambitions.
5. **Roadmap.** The team agrees priorities, dependencies, responsibilities, milestones, resources and measures.
6. **Continuous Improvement.** People review changes and outcomes over time. Automated plans and continuous monitoring are future work.

The eight-slide presentation is retained. The journey slide and explorers now distinguish both diagnostic stages. The original five icons are reused. The report and management routes remain distinct for charities, businesses, investors and funders.

## Source and scoring

The controlled corpus comes from the 21 October 2026 export **SORP2026-All-150-Questions-and-Guidance.xlsx**, Build 55, commit `7bdb36d0276ca2ee07b0bb14c7c3f6a2391d5ded`. The master sheet has 25 baseline items followed by 125 detailed items. The importer uses only the latter. The original Communications label maps to the existing MID Communication key. IDs, wording, written prompts and all five question-specific star descriptions are preserved. The source workbook remains outside the website repository.

Cross-check against `mysocialimpact/SORP2026` commit `593d50637b97f9acd56d91dd1614b9b1cfb85e72` in `src/features/excellence/{purpose,leadership,data,delivery,communications}.ts` plus the separate Purpose and Leadership guidance files showed exact matches for all 125 questions, 100 rationales, 500 star descriptions and reflection prompts. Each of the 81 possible totals was compared with each original scoring function, with 405 matches.

Snapshot retains its own mean of 25 ratings, five per pillar, and unchanged bands. Each Lite result averages 20 integer ratings from 1 to 5, rounds once to one decimal and applies the original cutoffs of 1.8, 2.6, 3.4 and 4.2. All five reflections are required for completion and contribute zero weight. Interviews never rescore. Counts track participation. Neither self-rating establishes outcomes or assurance. Changes can reflect a different understanding. A later professional view should be separately dated, attributed and evidence-linked. Combining scores needs methodological approval.

## Data and access

The verified MID session determines the active organisation and user. Requests check origin, membership context, revision, shape, request size and rate. The account allowance is shared across members of one organisation, including a one-person account. Questionnaire answers and conversations are private to the responding member. Responses autosave. The latest revision is editable, with a frozen copy captured for every interview. This is not a complete edit history. Preserve old bank versions and add explicit read support when introducing a new version.

An advisory lock and a unique index protect the free start. Its reservation is made after a valid opening question is generated. Failed starts leave the allowance available. A successfully opened session remains assigned to its chosen pillar and member. A user may pause and resume it without a new entitlement. Interview turns, drafts and corrections use revision checks. Reload My Progress after an ambiguous network failure to read the committed state.

Consent covers text storage, sending this pillar’s answers and turns to OpenAI, and optional browser transcription. The app retains no audio. The browser vendor may process speech. Submitted words are kept alongside editable topic notes. The member can share a completed interview with Marcus and revoke future reads. Revocation cannot retract copies already viewed. Sharing includes the saved questionnaire basis, transcript and corrected notes. Later saved corrections are visible while shared. Only the verified founder role can inspect shared records. No blanket consultant access was added.

The published Supported, Director and Bespoke monthly services are individually agreed. The existing report subscription table handles notifications. One-off report purchases and contact enquiries grant no extra interviews. No new recurring billing or pricing has been created. As a provisional commercial decision, only an agreement that explicitly includes interviews unlocks additional starts. In Founder Dashboard → Diagnostic Lite, find the exact account name, slug or ID and confirm the plan, reference and exclusive UTC end date. Revoke on early cancellation. Confirm this manual process and any usage limits with the business before launch. There is no automatic payment reconciliation. Expiry or revocation blocks new paid starts while preserving existing sessions, answers and results.

## Interview and operating cost

Browser speech synthesis reads the question. The Web Speech API supports dictation in compatible browsers. Starting dictation interrupts playback. Participants check and send each reply or type. This is turn-based voice with a manual send step. No always-listening audio stream is opened.

One server-side Chat Completions request per question uses `gpt-5.4-mini`, low reasoning, structured output, no tools, store disabled, 400 completion tokens maximum and an 18-second timeout. A session has up to ten questions and may end earlier. The model selects an unused neutral question based on the pillar, original ratings, written answers and conversation. It may supply a short verbatim topic and classify an answer. Only constrained prompts and validated source excerpts are displayed. The final reply uses the question’s default category. Groupings are AI-assisted and users should check them. No free-form advice, verification or plan is generated. The bounded prompt set limits conversational variety. The quality of selection and accent handling needs a real pilot.

Using the application rate table of USD 0.75 per million input tokens and USD 4.50 per million output tokens, ten calls at 2,000 input and 100 output tokens each cost about **USD 0.0195**. Ten at 5,000 and 250 cost **USD 0.04875**. These are illustrative estimates, not bounds. Long answers can cost more. No live provider cost or latency was measured. Browser speech adds no separately billed OpenAI audio calls. Infrastructure, retries, billing terms and staff time are excluded. Confirm current contracted rates before launch.

Founder metrics show Snapshot drafts plus completions, Lite participation by pillar, starts, completions, pauses, idle sessions, interrupted connections, errors, free and agreement use, account progression, enquiry counts, contact clicks and model usage. Estimated active duration caps gaps at three minutes. Model cost and latency are for saved successful calls only. Aggregate counts include test traffic in a test database. Clicks and agreement usage do not prove a sale.

## Release procedure

1. Keep the private JSON outside Git, the public directory and build artefacts. The pinned SHA-256 is `c6e1e92215ec19c03d572f8835a2e64f7014ad6e3e1bcafe84ad2a6b1f029063`. No original question set is missing.
2. Apply the additive migration `migrations/20261217_diagnostic_lite.sql` after the existing Excellence migration, using the migration owner on the intended database. Use `node scripts/import-lite.mjs /secure/path/diagnostic-bank.json` with the migration database URL. Repeating the import validates matching rows and refuses conflicting content. Confirm five 25-item rows for sorp-7bdb36d0 and the intended runtime grants.
3. Use the existing MID runtime database, authentication, APP_ORIGIN, CRON_SECRET and MID_EXCELLENCE_ENABLED=true. Set OPENAI_API_KEY with access to the configured model and the approved project. Existing optional organisation and project settings are reused. Do not use the local simulated transport in a deployment.
4. Verify browser microphone permissions over HTTPS on physical iOS, Android and desktop devices. Check accents, pauses, real latency, interrupted audio, provider failure, sensitive disclosures, hard-to-interpret answers, prompt injection attempts, neutrality and note fidelity. Verify real registration and return links, existing client access and test-to-live separation. Confirm retention, erasure and processor terms, consent copy, consultant access and manual agreement operations. No new time-based purge was introduced.
5. After approval, deploy with the normal release workflow and repeat smoke tests on the target domain. Roll back by restoring the prior app build if required. Leave stored data intact.

## Evidence

The production build and TypeScript checks passed. The repository test run passed 121 tests, skipped 25 conditional tests and had zero failures. Additional Chromium checks used an isolated PostgreSQL instance with synthetic verified identities, a simulated model transport and simulated speech events. They exercised actual application routes, database persistence and founder authorisation. They did not exercise external sign-in providers, live payment processing, real AI, live speech services or real customer records.

All 125 detailed questions were answered through the UI and checked for overflow at 1366×768, 390×844, 375×667, 320×568, 844×390, 768×1024 and 1024×650. The Snapshot was completed and reopened. Presentation controls, pillar explorer, six-stage navigation and scoring example passed at widths 1440, 820, 390 and 320. The workspace, interview, results, notes, support flow and founder metrics were visually reviewed. Long-form pages, transcripts and optional guidance may scroll.

The additional tests covered consent, incomplete answers, cross-origin calls, stale edits, two simultaneous starts, a failed first call, retry after provider failure, pause, resume, dictation interruption, permission denial, offline recovery, ten distinct questions, an amended score, editing and reopening notes, private records, sharing, revocation, a simulated agreement and early cancellation. They also covered a second member of the same organisation, unrelated accounts, old account context, a light-touch enquiry and founder visibility. These are engineering checks. No customer conversion or real-user satisfaction claims are made.
