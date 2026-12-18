import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { snapshotResult } from "../src/lib/free-snapshot";
import { reviewPreview } from "../src/lib/review-editorial";
import { criteria } from "../src/lib/rubric";
import {
  claimInvitation,
  manageInvitations,
  readInvitation,
} from "../src/lib/review-invitations";
import { database, query } from "../src/lib/db";
import { getReview, reviewAccess } from "../src/lib/reviews";
import type { Identity } from "../src/lib/auth";
const page = {
  page: 1,
  text: "Young people choose the topics for their mentoring sessions.",
  readable: true,
  extraction: "text" as const,
};
const welcome =
  "Young people get a real say in what happens at your mentoring sessions. Describing how they choose the topics helps your reader see what that involvement looks like.";
function fixture(lower: boolean, withStrength = false) {
  return snapshotResult(
    {
      organisation: "Youth Forum",
      reportTitle: "Mentoring",
      reportingPeriod: null,
      observationEvidenceIds: ["P1.1"],
      observation: welcome,
      criteria: criteria("excellence").map(({ id }, i) => ({
        id,
        // Both low-score fixtures total 24/80. Only one has a well-developed pillar.
        score: lower
          ? withStrength
            ? ([3, 3, 3, 1, 0, 0][i] ?? 1)
            : i < 4
              ? 2
              : 1
          : i < 8
            ? 3
            : 2,
        status:
          lower && withStrength && (i === 4 || i === 5)
            ? "not_demonstrated"
            : "assessed",
        evidenceIds: ["P1.1"],
        reason:
          "Page 1 clearly explains how young people shape mentoring sessions.",
      })),
    },
    [page],
    "excellence",
    "1.0.0-snapshot-v1-excellence",
    "Mentoring",
  );
}
test("the preview preserves warmth and score at 30 and 60 and limits evidence to the registered review", () => {
  for (const [lower, withStrength] of [
    [true, true],
    [true, false],
    [false, true],
  ]) {
    const result = fixture(lower, withStrength),
      preview = reviewPreview(result, "excellence");
    assert.equal(preview.note, welcome);
    assert.equal(preview.rating?.percent, lower ? 30 : 60);
    assert.equal(
      preview.rating?.label,
      lower ? "Developing" : "Well developed",
    );
    assert.equal(preview.areas.length, 5);
    if (!withStrength) {
      // A warm introduction is still appropriate when no pillar earns praise.
      assert.deepEqual(preview.strengths, []);
    } else {
      assert.ok(preview.strengths.length > 0);
      assert.equal(
        preview.strengths[0].detail,
        "Your report clearly explains how young people shape mentoring sessions.",
      );
    }
    assert.doesNotMatch(
      JSON.stringify(preview),
      /Page 1|P1\.1|Young people choose the topics|evidenceIds/,
    );
    assert.equal(result.readingNotes?.[0].evidence[0].quote, page.text);
  }
});
test(
  "published invitations isolate copies, require the verified recipient and tolerate concurrent claims",
  { skip: process.env.RUN_DATABASE_TESTS !== "1" },
  async () => {
    assert.equal(
      new URL(process.env.DATABASE_URL!).pathname,
      "/my_impact_director_validation",
    );
    const tag = randomUUID(),
      account = (label: string, founder = false): Identity => ({
        id: label + tag,
        name: label,
        email: label + tag + "@example.test",
        emailVerified: true,
        founder,
      }),
      issuer = account("issuer", true),
      recipient = account("recipient"),
      other = account("other");
    const sha = "test-" + tag,
      result = fixture(true);
    try {
      for (const u of [issuer, recipient, other])
        await query(
          "INSERT INTO director.users(id,email,name,email_verified_at) VALUES($1,$2,$3,now())",
          [u.id, u.email, u.name],
        );
      // A private upload with the same bytes already exists in the recipient account.
      for (const u of [issuer, recipient])
        await query(
          "INSERT INTO director.reports(owner_id,title,sha256,file_bytes,consent_version,commercial_model,report_context) VALUES($1,'Mentoring',$2,'test','validation','snapshot_v1',$3)",
          [
            u.id,
            sha,
            { stage: "published", priorities: "private editorial note" },
          ],
        );
      const [v] = await query<{ id: string }>(
        "INSERT INTO director.reviews(report_id,version,framework,status,result) SELECT id,$2,'excellence','complete',$3 FROM director.reports WHERE owner_id=$1 RETURNING id",
        [issuer.id, result.version, result],
      );
      await assert.rejects(manageInvitations(recipient, v.id, other.email));
      const [inv] = await manageInvitations(issuer, v.id, recipient.email),
        token = inv.path.split("#invite.")[1];
      assert.deepEqual(
        (await readInvitation(token, false)).invitation?.preview,
        reviewPreview(result, "excellence"),
      );
      await assert.rejects(claimInvitation(other, inv.nonce));
      await assert.rejects(
        claimInvitation({ ...recipient, emailVerified: false }, inv.nonce),
      );
      await assert.rejects(claimInvitation(issuer, inv.nonce));
      const [a, b] = await Promise.all([
        claimInvitation(recipient, inv.nonce),
        claimInvitation(recipient, inv.nonce),
      ]);
      assert.deepEqual(a, b);
      assert.notEqual(a.id, v.id);
      const saved = await getReview(recipient, a.id);
      assert.ok(await reviewAccess(recipient, saved));
      assert.deepEqual(saved.report_context, {
        stage: "published",
        priorities: "",
      });
      assert.equal(saved.initiated_by, recipient.id);
      await assert.rejects(getReview(recipient, v.id));
      await assert.rejects(getReview(other, a.id));
      await manageInvitations(issuer, v.id, undefined, inv.nonce);
      await assert.rejects(readInvitation(token, false));
      assert.ok((await getReview(recipient, a.id)).result);
    } finally {
      await query("DELETE FROM director.reports WHERE sha256=$1", [sha]);
      await query(
        "DELETE FROM director.users WHERE canonical_owner_id=$1 AND id<>$1",
        [recipient.id],
      );
      await query("DELETE FROM director.users WHERE id=ANY($1::text[])", [
        [issuer.id, recipient.id, other.id],
      ]);
      await database().end();
    }
  },
);
