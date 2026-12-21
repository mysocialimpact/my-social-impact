import { runEnrichment } from "@/lib/bi/enrichment";
import {
  manualReady,
  founderSender,
  checkManualReview,
  manualAccount,
} from "@/lib/bi/manual-sender";
import { performanceData } from "@/lib/bi/overview";
import { FOUNDER_OWNER } from "@/lib/founder-policy";
import { regionOf } from "@/lib/challenge-regions";
import {
  campaignAction,
  campaignEntries,
  requirePilotApproval,
} from "@/lib/bi/challenge";
import {
  activity,
  importContacts,
  network,
  resolve,
} from "@/lib/bi/network-store";
import { mission, connect } from "@/lib/bi/mission-store";
import { capture, dashboard } from "@/lib/bi/ledger";
import { sheetId, sync } from "@/lib/bi/sheets";
import { z } from "zod";
import { founder } from "@/lib/auth";
import { query, transaction, type PoolClient } from "@/lib/db";
import {
  sameOrigin,
  readJson,
  failure,
  AppError,
  rateLimit,
} from "@/lib/security";
import {
  save,
  snapshot,
  settings,
  bad,
  key,
  lock,
  audit,
  byId,
  mark,
  block,
  current,
} from "@/lib/bi/store";
import {
  mailbox,
  company,
  gmailReady,
  gmailHealth,
  gmailAddresses,
  lookupCorrespondence,
} from "@/lib/bi/google";
import type { Item, Data } from "@/lib/bi/model";
const json = (value: unknown) =>
  Response.json(value, { headers: { "cache-control": "private,no-store" } });
export async function GET(req: Request) {
  try {
    const actor = (await founder(req)).id;
    const p = new URL(req.url).searchParams;
    if (p.has("performance")) return json(await performanceData());
    if (p.has("challenge"))
      return json(await campaignEntries(regionOf(p.get("region"))));
    if (p.has("network")) return json(await network(p.get("after")));
    if (p.has("work"))
      return json(
        await query(
          "select stream,status,checked,detail from director.bi_work where org=$1 order by stream",
          [z.uuid().parse(p.get("work"))],
        ),
      );
    if (p.has("observations"))
      return json(
        await query(
          "select observation,category,source,observed,confidence,facts from director.bi_observations where org=$1 order by observed desc,category",
          [z.uuid().parse(p.get("observations"))],
        ),
      );
    if (p.has("history"))
      return json(
        await query(
          "select actor,action,record,at,source,fields,confidence from director.bi_history where record=$1 or record in (select id from director.bi_records where org=$1) order by at desc limit 100",
          [z.uuid().parse(p.get("history"))],
        ),
      );
    if (p.has("sources"))
      return json(
        (
          await query("select evidence from director.bi_records where id=$1", [
            z.uuid().parse(p.get("sources")),
          ])
        )[0],
      );
    const after = p.get("after");
    return json({
      ...(await snapshot(after, false, true)),
      ...(after
        ? {}
        : {
            ...(await dashboard()),
            mission: await mission(actor),
            activity: await activity(),
            tokens: await query(
              "select id,label,expires from director.bi_tokens where expires>now()",
            ),
            gmail: gmailReady(),
            gmailAddresses: gmailAddresses(),
            gmailReadOnly: !!process.env.BI_GMAIL_READONLY,
            sheet: sheetId(),
            sync: !!process.env.BI_SHEETS_REFRESH,
            send: manualReady() && actor === FOUNDER_OWNER,
            sender: founderSender,
            companies: !!process.env.COMPANIES_HOUSE_KEY,
          }),
    });
  } catch (e) {
    return failure(e);
  }
}
async function patch(
  c: PoolClient,
  x: Item,
  data: Data,
  actor: string,
  action: string,
) {
  await c.query(
    "update director.bi_records set data=data||$2::jsonb, revision=revision+1,updated=now() where id=$1",
    [x.id, data],
  );
  await audit(c, actor, action, x.id);
}
const command = z.object({
  action: z.string(),
  id: z.uuid().optional(),
  revision: z.number().optional(),
  value: z.unknown().optional(),
});
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = (await founder(req)).id;
    await rateLimit("bi:" + actor, 120, 60);
    const { action, id, revision, value } = command.parse(
      await readJson(req, 100000),
    );
    if (action === "senderHealth") {
      if (actor !== FOUNDER_OWNER) bad("Only Marcus can verify sending access");
      await manualAccount();
      return json({
        message:
          "Sending permission verified for " +
          founderSender +
          ". No email was sent.",
      });
    }
    if (action === "enrich") {
      const org = z.uuid().parse(id);
      const result = await runEnrichment(org);
      const info = result.saved[0];
      if (!info)
        throw new AppError(
          503,
          "The research run failed and is queued to retry.",
        );
      return json({
        message:
          info.status +
          " · " +
          info.pages +
          " pages checked · " +
          info.people +
          " decision-makers",
        ...result,
      });
    }
    if (action === "gmailHealth")
      return json({ accounts: await gmailHealth() });
    if (action === "sync") {
      await rateLimit("bi-sheet:" + actor, 3, 60);
      const result = await sync();
      await transaction((c) => audit(c, actor, "sync"));
      return json(result);
    }
    if (action === "save") return json(await save(actor, value));
    if (action === "company")
      return json(await company(z.string().parse(value)));
    if (action === "gmail") {
      const x = await transaction((c) => byId(c, id!));
      if (x.kind !== "person" && x.kind !== "draft")
        bad("Select a contact or sent draft");
      const draft = x.kind === "draft";
      if (draft && (!x.data.sent || !gmailAddresses().includes(x.data.sender)))
        bad("Check sending account");
      const events = draft
        ? await (
            await mailbox(
              process.env.BI_GMAIL_READONLY
                ? gmailAddresses().indexOf(x.data.sender)
                : x.data.sender !== process.env.BI_GOOGLE_EMAIL,
            )
          ).lookup(x.data.recipient, x.data.threadId)
        : await lookupCorrespondence(x.data.email);
      const exchange = events.find(
        (e) =>
          e.incoming &&
          events.some((out) => !out.incoming && out.thread === e.thread),
      );
      const event = draft
        ? events.find((e) => e.incoming && e.time > x.data.sent)
        : exchange || events[0];
      if (!event) return json({ message: "No matching correspondence found" });
      const mutual = !draft && !!exchange;
      if (draft)
        await transaction(async (c) => {
          await lock(c);
          const current = await byId(c, x.id);
          if (current.revision !== x.revision) bad("Reload the draft");
          await patch(
            c,
            x,
            { replied: event.time, thread: event.thread, stage: "Replied" },
            actor,
            "reply",
          );
          await capture(c, "Added · Gmail reply", x.id, x.person);
        });
      else
        return json(
          await save(actor, {
            kind: "relationship",
            org: x.org,
            person: id,
            request:
              "gmail-" +
              id +
              "-" +
              (mutual ? "mutual-" : "") +
              event.time.replace(/[^0-9]/g, ""),
            source: event.thread,
            confidence: 100,
            data: {
              type: mutual ? "Mutual correspondence" : "Email",
              name: mutual
                ? "Gmail · sent and received"
                : event.incoming
                  ? "Incoming email"
                  : "Sent email",
              thread: event.thread,
              lastContact: event.time.slice(0, 10),
            },
          }),
        );
      return json({ message: "Reply found" });
    }
    if (action === "send") {
      if (!manualReady() || actor !== FOUNDER_OWNER) bad("Sending disabled");
      const account = await manualAccount();
      const x = await transaction(async (c) => {
        await lock(c);
        const x = await byId(c, id!);
        checkManualReview(x, actor, revision, value);
        if (x.data.campaign === "gbic") await requirePilotApproval(c);
        const { o, person } = await current(c, x);
        const duplicates = await c.query(
          "select id from director.bi_records where kind='draft' and id<>$1 and data->>'recipient'=$2 and (data->>'stage' in ('Sending','Check Gmail') or (data ? 'sent' and (data->>'body'=$3 or (data->>'sent')::timestamptz>now()-interval '24 hours')))",
          [x.id, x.data.recipient, x.data.body],
        );
        if (duplicates.rowCount)
          bad("Duplicate or recent delivery. Check Gmail.");
        await patch(
          c,
          x,
          {
            stage: "Sending",
            temperature: o.warm ? "Warm" : "Unconfirmed",
            proposition: o.proposition,
            geography: o.org.data.country || "Unknown",
            size: o.size.employees,
            seniority: person.data.seniority || "Unknown",
            trigger: x.data.trigger || "None",
          },
          actor,
          "sending",
        );
        return x;
      });
      try {
        const sent = await account.send(x);
        await transaction(async (c) => {
          await lock(c);
          if (x.data.triggerId)
            await c.query(
              "update director.bi_records set data=data||jsonb_build_object('used','Yes'),revision=revision+1,updated=now() where id=$1 and kind='trigger'",
              [x.data.triggerId],
            );
          await patch(
            c,
            x,
            { ...sent, sent: new Date().toISOString(), stage: "Contacted" },
            actor,
            "sent",
          );
        });
      } catch {
        await transaction((c) =>
          patch(c, x, { stage: "Check Gmail" }, actor, "uncertain"),
        );
        bad("Delivery uncertain. Check Gmail before any further action.");
      }
      return json({
        ok: true,
        message: "Sent from " + founderSender + " to " + x.data.recipient + ".",
      });
    }
    return json(
      await transaction(async (c) => {
        await lock(c);
        if (action === "challenge") return campaignAction(c, actor, value);
        if (action === "network") return importContacts(c, actor, value);
        if (action === "resolve") return resolve(c, actor, value);
        if (action === "mission") return connect(c, actor, value);
        if (action === "removeObservation") {
          const obs = z.string().parse(value);
          const result = await c.query(
            "delete from director.bi_observations where org=$1 and observation=$2",
            [id, obs],
          );
          if (!result.rowCount) bad("Observation not found");
          await audit(c, actor, "Removed observation", id);
          return { ok: true };
        }
        if (action === "choose") {
          const x = await byId(c, id!);
          if (x.kind !== "organisation") bad("Select an organisation");
          await c.query(
            "insert into director.bi_choices(org,choice) values($1,$2) on conflict(org) do update set choice=excluded.choice,changed=now()",
            [id, z.enum(["Open", "Saved", "Dismissed"]).parse(value)],
          );
        } else if (action === "settings") {
          await c.query(
            "insert into director.bi_settings values(true,$1) on conflict(id) do update set data=excluded.data",
            [settings.parse(value)],
          );
        } else if (action === "key" || action === "catalogueKey") {
          await audit(c, actor, "issue");
          return key(c, z.string().parse(value), action === "catalogueKey");
        } else if (action === "revoke") {
          await c.query("delete from director.bi_tokens where id=$1", [
            z.uuid().parse(id),
          ]);
        } else {
          const x = await byId(c, id!);
          if (x.revision !== revision)
            throw new AppError(409, "Reload before continuing");
          if (action === "delete") {
            if (
              x.data.stage === "Sending" ||
              (
                await c.query(
                  "select id from director.bi_records where (org=$1 or person=$1) and data->>'stage'='Sending'",
                  [id],
                )
              ).rowCount
            )
              bad("Delivery in progress");
            await c.query(
              "update director.bi_history set source=null where record=$1 or record in (select id from director.bi_records where org=$1 or person=$1)",
              [id],
            );
            if (x.kind === "person" || x.kind === "organisation")
              await c.query(
                "delete from director.bi_network where org=$1 or person=$1",
                [id],
              );
            if (x.data.networkId)
              await c.query("delete from director.bi_network where id=$1", [
                x.data.networkId,
              ]);
            if (x.kind === "person" || x.data.professionalEmail)
              await c.query(
                "update director.bi_work set detail=detail-'references',status='Partial' where org=$1 and stream='Gmail' and detail?'references'",
                [x.org],
              );
            await c.query("delete from director.bi_records where id=$1", [id]);
            if (x.person) await capture(c, "Evidence removed", id, x.person);
          } else if (
            action === "suppress" &&
            ["organisation", "person"].includes(x.kind)
          )
            await block(c, x);
          else if (
            action === "approve" &&
            x.kind === "draft" &&
            x.data.stage === "Draft prepared"
          ) {
            if (x.data.campaign === "gbic") {
              const contact = await byId(c, x.person!);
              const org = await byId(c, x.org!);
              await mark(c, [contact, org]);
              if (
                actor !== FOUNDER_OWNER ||
                org.blocked ||
                contact.blocked ||
                contact.data.ended ||
                contact.data.email !== x.data.recipient ||
                !x.data.recipient
              )
                bad("Marcus must check the current contact and message.");
            } else await current(c, x);
            await patch(
              c,
              x,
              {
                stage: "Approved",
                sender: founderSender,
                approvedBy: actor,
                approved: new Date().toISOString(),
              },
              actor,
              action,
            );
            return { ok: true };
          } else if (action === "review" && x.kind === "report") {
            const v = z
              .object({
                reportId: z.uuid().optional(),
                strengths: z.string().max(2000).optional(),
                improvements: z.string().max(2000).optional(),
                discussion: z.string().max(2000).optional(),
                opener: z.string().max(2000).optional(),
              })
              .parse(value);
            if (
              v.reportId &&
              !(
                await c.query(
                  "select id from director.reports where id=$1 and owner_id=$2 and origin='founder' and expires_at>now()",
                  [v.reportId, actor],
                )
              ).rowCount
            )
              bad("Select a private report owned by this founder");
            await patch(
              c,
              x,
              {
                ...v,
                reviewStatus:
                  v.reportId || x.data.reportId ? "Linked" : "Queued",
              },
              actor,
              action,
            );
            return { ok: true };
          } else bad("Unsupported action");
        }
        await audit(c, actor, action, id);
        return { ok: true };
      }),
    );
  } catch (e) {
    return failure(
      (e as { code?: string }).code === "23505"
        ? new AppError(409, "Duplicate or pending draft")
        : e,
    );
  }
}
