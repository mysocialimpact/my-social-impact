# Arcade curator handoff

Give each independent developer only the [developer interface](./developer-interface.md), their own brief and the neutral transport. Keep A, B and C in separate private workspaces and storage locations with separate access. Keep the full archive, settings, prompts, private source and mapping out of this public repository and out of the public deployment. Game D was submitted independently. Its preserved source is the reference for the human-directed Game E commission. Retain each release independently.

1. Save the original ZIP in private, versioned or write-once storage. Compute `sha256sum submission.zip`. Record its immutable private object reference. Preserve submitted bytes and inspect a copy. Accept a corrected submission as a new version with a new digest.
2. Publish only the unmodified contents of `site/` to a dedicated, identity-neutral HTTPS origin for that slot. Use a new digest-named directory for each version, with `index.html` as entry point. Check the served files against the original, including every asset. Verify Start, Restart, touch, keyboard, uniform scale, audio shutdown, checkpoints, return from another game and pre-play model credits and post-play ratings in staging. Keep incomplete or failed submissions out of the production catalogue.
3. Register the private record with the database owner, using bound parameters in the following statement. The runtime can read only the attribution fields it needs. The archive contains all original source, settings and output. Use a private object identifier without embedded access tokens.

```sql
INSERT INTO director.arcade_releases
  (slot, sha256, creator, development_settings, archive_ref,
   parent_slot, parent_sha256, submitted_at)
VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8);
```

4. For A–C, the two parent fields are NULL. The existing schema accepts a supplied D with both parent fields NULL and `lineage_status` set to `unverified`. Preserve its independent source record.
5. Append one public record to `src/lib/arcade-releases.json` and deploy the gallery through the existing website project. This is registration data. The game package needs no code edits. Example shape:

```json
{"slot":"A","sha256":"<64 lowercase hex characters>","url":"https://<neutral-slot-origin>/<digest>/index.html"}
```

The homepage features Game A. The most recent entry per slot is its current release. Ratings, play receipts and player-facing credits are scoped to the exact digest. The gallery build derives its allowed frame origins from this registry. When empty, the windows show gallery-owned poster art and the homepage feature renders nothing. The homepage places the playable feature after the existing review and pricing content.

For Games A–D, the API stores anonymous session receipts in a 90-day HttpOnly cookie and keeps first-submitted 1–5 scores in `director.arcade_plays`. It does not request an account. The previous reveal endpoint remains compatible with older clients. The gallery shows the published edition’s credit before play. This is a browser-observed play signal, not proof against scripted responses or repeat anonymous visitors.

## Game E · World of Wonder 1.0.0

The preserved reference is Game D's independent source commit `786b99658fa52bfdd5f4085836d4a483026910c2`. Its `dist` tree and the gallery's `public/games/afterglow-relay` tree at gallery commit `5bebdbe76f8eefab8528c8b9ea3d5f611be4fcff` both have Git tree ID `838891d85f7f6ade901b183539e387a7a169adbd`. The published Game D package has SHA-256 `f8350a517a17f32d003458cb12eadc44dda3ce0153aef6d524e02b044e0405de`.

The director selected an approaching, depth-scaled crowd in place of rooftop flight, with clipboard officials and eccentric festival-goers sharing the street. Colour and dance transform the officials. The Dull World → World of Wonder meter gives those actions a visible consequence. The director commissioned the floating Pink Cow, timed MOO-ZOOKA, a player-triggered Love Bomb and a new parade after the celebration. Humour and synchronised dancing set the tone of the commission. The first four games retain their original shared-prompt comparison.

E's independent runtime, art and audio are under `public/games/fun-police`. Its package digest in `src/lib/arcade-releases.json` identifies the exact playable edition. Append a new release for subsequent creative rounds. Keep the complete brief, tool settings, confirmed model credit and archive privately with this edition.

Releases marked with the browser ballot setting save a release-specific ballot in the visitor's browser using a signed, 90-day HttpOnly cookie on `/api/arcade`. These ballots stay on the visitor’s device. A local `wonder-played` event follows a deliberate in-game action inside the active sandbox. All four 1–5 scores have equal weight. Set `ARCADE_RELEASE_CREDITS` to a server-only JSON object keyed by the exact release SHA-256. The gallery and homepage show the matching display credit before play. Only a played game accepts a rating. The cookie signature uses the site's existing `CRON_SECRET` with an arcade-specific signing context. Clearing cookies resets the local ballot. The five current releases use browser ballots.

## Game E · World of Wonder 2.0.0

The five-level campaign is a second human-directed iteration of Game E. The first edition remains playable at `/games/fun-police-v1/index.html`. Its five files match the original published ZIP (SHA-256 `869b3cc31b56bb2821d5355af4b2d1e8154e1a4f2e8b2abcfdd057692f9effc5`). The latest Game E release is selected by publication order. Each edition has a separate digest and ballot.

The director retained direct targeting on Easy and requested a separately steered cannon on Hard, a losing condition at zero impact, increasingly demanding levels and a timed scorecard after each Love Bomb. The campaign follows the people behind a free gig, a shared garden, a street kitchen, a step-free crossing and the final festival. The consequences of a shot or an escaped official appear at each project site. Personal bests belong to the player's browser and difficulty. The gallery stores them separately from the four ratings.
