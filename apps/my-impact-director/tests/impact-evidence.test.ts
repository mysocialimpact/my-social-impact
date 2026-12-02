import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { Client } from "pg";
import { database, query } from "../src/lib/db";
import {
  impactDiagnostics,
  latestSnapshot,
  refreshImpact,
  readinessQuery,
} from "../src/lib/impact";
import { measurementLabel, metricIds } from "../src/lib/impact-definitions";
import { FOUNDER_OWNER } from "../src/lib/founder-policy";
test("a missing measurement and a measured zero remain distinct", () => {
  assert.equal(measurementLabel(undefined), "Not yet measured");
  assert.equal(measurementLabel(0), "0");
});
test(
  "verified measurements, multi-sector identities, consented cohorts and immutable history",
  { skip: process.env.RUN_IMPACT_TESTS !== "1" },
  async (t) => {
    const url = new URL(process.env.DATABASE_URL!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const admin = new Client({ connectionString: url.toString() });
    await admin.connect();
    const name = "impact_test_" + randomUUID().replaceAll("-", "");
    await admin.query("CREATE DATABASE " + name);
    url.pathname = "/" + name;
    process.env.DATABASE_URL = url.href;
    t.after(async () => {
      await database().end();
      await admin.query("DROP DATABASE " + name + " WITH (FORCE)");
      await admin.end();
    });
    for (const f of (await readdir("migrations")).sort())
      if (f.endsWith(".sql"))
        await database().query(await readFile("migrations/" + f, "utf8"));
    assert.equal(await latestSnapshot(), undefined);
    await refreshImpact("test");
    assert.deepEqual(
      Object.values((await latestSnapshot()).measurements),
      metricIds.map(() => 0),
    );
    for (let i = 0; i < 21; i++) {
      const id = "client-" + i,
        org = "org-" + i;
      await query(
        "INSERT INTO director.users(id,email,name,account_class,email_verified_at,classification_reason) VALUES($1,$2,'Test customer','customer',now(),'Verified registration')",
        [id, id + "@unit.invalid"],
      );
      await query(
        "INSERT INTO director.impact_members(account_id,organisation_ref,evidence_ref,verified_by) VALUES($1,$2,'fixture','fixture')",
        [id, org],
      );
      const [{ id: report }] = await query<{ id: string }>(
        "INSERT INTO director.reports(owner_id,initiated_by,title,sha256,file_bytes,consent_version,origin,reporting_period) VALUES($1,$1,'Private synthetic file',$1,'','test','customer','2025') RETURNING id",
        [id],
      );
      await query(
        "INSERT INTO director.reviews(report_id,initiated_by,version,status,origin,framework,result) VALUES($1,$2,$3,'complete','customer','claims',jsonb_build_object('version',$3::text,'scores',jsonb_build_object('claims',jsonb_build_object('overall',66,'provisional',false))))",
        [report, id, i === 20 ? "v2" : "v1"],
      );
      await query(
        "INSERT INTO director.impact_report_context(report_id,organisation_ref,report_type,evidence_ref,verified_by) VALUES($1,$2,'annual','fixture','fixture')",
        [report, org],
      );
      await query(
        "INSERT INTO director.impact_categories VALUES($1,'Funders & Investors','Verified','fixture','fixture'),($1,'B Corps','Self-declared','fixture','fixture')",
        [org],
      );
      if (i !== 19)
        await query(
          "INSERT INTO director.impact_permissions(report_id,actor_id,version,granted) VALUES($1,$2,1,true)",
          [report, id],
        );
    }
    await query(
      "INSERT INTO director.users(id,email,name,canonical_owner_id) VALUES('alias','alias@unit.invalid','Linked','client-0')",
    );
    await query(
      "INSERT INTO director.impact_members VALUES('alias','org-0','fixture','fixture',now())",
    );
    for (const [id, cls, origin] of [
      [FOUNDER_OWNER, "founder", "customer"],
      ["qa", "test", "customer"],
      ["old", "unclassified", null],
      ["unverified-external", "customer", "customer"],
    ]) {
      await query(
        "INSERT INTO director.users(id,email,name,account_class,email_verified_at,classification_reason) VALUES($1,$2,'excluded',$3,now(),'Verified registration')",
        [id, id + "@unit.invalid", cls],
      );
      await query(
        "INSERT INTO director.reports(owner_id,initiated_by,title,sha256,file_bytes,consent_version,origin) VALUES($1,$1,'Private excluded',$1,'','test',$2)",
        [id, origin],
      );
    }
    await query(
      "INSERT INTO director.reports(owner_id,initiated_by,title,sha256,file_bytes,consent_version,origin) VALUES('client-0','alias','Linked upload','alias','','test','customer'),('client-0','client-0','Test event','test','','test','test')",
    );
    await refreshImpact("test");
    const result = await latestSnapshot(),
      d = await impactDiagnostics();
    assert.equal(result.measurements.organisations, 21);
    assert.equal(result.measurements.reports, 22);
    assert.equal(result.measurements.assessments, 21);
    assert.equal(result.measurements.claims, 21);
    assert.deepEqual(d.history[0], result);
    assert.equal(d.history.length, 2);
    assert.equal(d.sectors.length, 2);
    assert.deepEqual(d.completedReportChannels, [
      { channel: "sorp2026", reports: 0 },
      { channel: "my-impact-director", reports: 0 },
      { channel: "unattributed", reports: 21 },
    ]);
    await query(
      "UPDATE director.reports SET entry_channel='sorp2026' WHERE owner_id IN ('client-0','qa','old','unverified-external')",
    );
    await query(
      "UPDATE director.reports SET entry_channel='my-impact-director' WHERE owner_id='client-1'",
    );
    await query(
      "INSERT INTO director.reports(owner_id,initiated_by,title,sha256,file_bytes,consent_version,origin,entry_channel) VALUES('alias','alias','Duplicate from a linked account','client-0','','test','customer','my-impact-director')",
    );
    await query(
      "INSERT INTO director.reviews(report_id,initiated_by,version,status,origin,framework,result) SELECT r.id,r.owner_id,'v2','complete','customer','report','{\"version\":\"v2\",\"scores\":{\"report\":{\"overall\":80}}}'::jsonb FROM director.reports r WHERE r.owner_id='alias'",
    );
    await query(
      "INSERT INTO director.reviews(report_id,initiated_by,version,status,origin,framework,result) SELECT r.id,r.owner_id,'v3','failed','customer','report','{\"scores\":{\"report\":{\"overall\":80}}}'::jsonb FROM director.reports r WHERE r.title='Linked upload'",
    );
    assert.deepEqual((await impactDiagnostics()).completedReportChannels, [
      { channel: "sorp2026", reports: 1 },
      { channel: "my-impact-director", reports: 1 },
      { channel: "unattributed", reports: 19 },
    ]);
    assert.equal(d.coverage.granted, 20);
    assert.equal(d.cohorts.length, 2);
    assert.ok(
      d.cohorts.every((c) => String(c.publication).startsWith("Suppressed")),
    );
    const [{ id: report }] = await query<{ id: string }>(
      "SELECT id FROM director.reports WHERE owner_id='client-19'",
    );
    const permission = async (grant: boolean) =>
      query(
        "INSERT INTO director.impact_permissions(report_id,actor_id,granted,version) VALUES($1,'client-19',$2,1)",
        [report, grant],
      );
    await permission(true);
    const cohorts = await query<{
      version: string;
      reports: number;
      publication: string;
    }>(readinessQuery);
    assert.equal(cohorts.find((c) => c.version === "v1")?.reports, 20);
    assert.match(
      cohorts.find((c) => c.version === "v1")!.publication,
      /Withheld/,
    );
    await permission(false);
    assert.equal((await impactDiagnostics()).coverage.granted, 20);
    assert.ok(
      (await query<{ publication: string }>(readinessQuery)).every((c) =>
        c.publication.startsWith("Suppressed"),
      ),
    );
    await query(
      "UPDATE director.impact_categories SET basis='Verified' WHERE sector='B Corps' AND organisation_ref='org-0'",
    );
    assert.ok(
      (await impactDiagnostics()).cohorts.some(
        (c) => c.sector === "B Corps" && c.reports === 1,
      ),
    );
  },
);
