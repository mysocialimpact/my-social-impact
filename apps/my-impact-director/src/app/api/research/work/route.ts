import { z } from "zod";
import { transaction } from "@/lib/db";
import { agent, bad, hash, input, lock, byId, mark } from "@/lib/bi/store";
import { AppError, readJson, failure } from "@/lib/security";
const log = input
  .pick({ request: true, source: true })
  .extend({
    org: z.uuid(),
    stream: z.enum(["Reports", "News", "Contacts", "Company"]),
    status: z.enum(["Empty", "Partial", "Blocked"]),
    note: z.string().trim().min(4).max(500),
  })
  .strict();
export async function POST(req: Request) {
  try {
    const actor = await agent(req);
    const a = log.parse(await readJson(req, 4000));
    const u = new URL(z.url({ protocol: /^https$/ }).parse(a.source));
    if (u.username || u.password || u.hostname === "mail.google.com")
      bad("Public sources only");
    const digest = hash(JSON.stringify(a));
    const result = await transaction(async (c) => {
      await lock(c);
      const existing = (
        await c.query(
          "select digest from director.bi_history where actor=$1 and request=$2",
          [actor, a.request],
        )
      ).rows[0];
      if (existing) {
        if (existing.digest !== digest)
          throw new AppError(409, "Changed request");
        return { id: a.org, replay: true };
      }
      const org = await byId(c, a.org);
      await mark(c, [org]);
      if (org.kind !== "organisation" || org.blocked)
        throw new AppError(403, "Restricted");
      const changed = await c.query(
        `insert into director.bi_work(org,stream,status,checked,detail)
         values($1,$2,$3,now(),$4)
         on conflict(org,stream) do update set status=excluded.status,checked=now(),detail=director.bi_work.detail||excluded.detail
         where director.bi_work.status<>'Found'`,
        [a.org, a.stream, a.status, { source: a.source, note: a.note }],
      );
      if (!changed.rowCount)
        throw new AppError(409, "Existing evidence protected");
      await c.query(
        "insert into director.bi_history(actor,record,request,digest,source,action) values($1,$2,$3,$4,$5,$6)",
        [
          actor,
          a.org,
          a.request,
          digest,
          a.source,
          a.stream + " · " + a.status,
        ],
      );
      return { id: a.org, status: a.status };
    });
    return Response.json(result);
  } catch (e) {
    return failure(e);
  }
}
