# Arcade curator handoff

Give each independent developer only the [developer interface](./developer-interface.md), their own brief and the neutral transport. Keep A, B and C in separate private workspaces and storage locations with separate access. Keep the full archive, settings, prompts, private source and mapping out of this public repository and out of the public deployment. Give the director of D a copy of the exact accepted C archive. Record D's human directions and C's original digest in the private record. Retain both independently.

1. Save the original ZIP in private, versioned or write-once storage. Compute `sha256sum submission.zip`. Record its immutable private object reference. Preserve submitted bytes and inspect a copy. Accept a corrected submission as a new version with a new digest.
2. Publish only the unmodified contents of `site/` to a dedicated, identity-neutral HTTPS origin for that slot. Use a new digest-named directory for each version, with `index.html` as entry point. Check the served files against the original, including every asset. Verify Start, Restart, touch, keyboard, uniform scale, audio shutdown, checkpoints, return from another game and the rating/reveal sequence in staging. Keep incomplete or failed submissions out of the production catalogue.
3. Register the private record with the database owner, using bound parameters in the following statement. The runtime can read only the attribution fields it needs. The archive contains all original source, settings and output. Use a private object identifier without embedded access tokens.

```sql
INSERT INTO director.arcade_releases
  (slot, sha256, creator, development_settings, archive_ref,
   parent_slot, parent_sha256, submitted_at)
VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8);
```

4. For A–C, the two parent fields are NULL. For a verified iteration in D they are 'C' and the SHA-256 of the original C submission. When a supplied D release has unverified lineage, leave both parent fields NULL and record `lineage_status` as `unverified` in its private development settings until the curator verifies the source. Include human direction and the underlying model in D's creator attribution.
5. Append one public record to `src/lib/arcade-releases.json` and deploy the gallery through the existing website project. This is registration data. The game package needs no code edits. Example shape:

```json
{"slot":"A","sha256":"<64 lowercase hex characters>","url":"https://<neutral-slot-origin>/<digest>/index.html"}
```

Publication order selects the homepage's first slot. The most recent entry per slot is its current release. Ratings, play receipts and creator gates are scoped to the exact digest. The gallery build derives its allowed frame origins from this registry. When empty, all four windows show gallery-owned poster art and the homepage feature renders nothing. The homepage places the playable feature after the existing review and pricing content.

The API stores anonymous session receipts in a 90-day HttpOnly cookie and keeps first-submitted 1–5 scores in `director.arcade_plays`. It does not request an account. The public route returns attribution only for a played and rated version. This is a browser-observed play signal, not proof against scripted responses or repeat anonymous visitors.
