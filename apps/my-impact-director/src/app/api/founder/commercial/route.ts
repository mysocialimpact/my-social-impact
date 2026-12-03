import { founder } from "@/lib/auth";
import {
  commercialIntelligence,
  experimentUpdate,
} from "@/lib/commercial-intelligence";
import { query } from "@/lib/db";
import { sameOrigin, readJson, failure } from "@/lib/security";
export async function GET(req: Request) {
  try {
    await founder(req);
    return Response.json(
      await commercialIntelligence(new URL(req.url).searchParams),
      { headers: { "cache-control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await founder(req);
    const input = experimentUpdate.parse(await readJson(req));
    await query(
      "INSERT INTO director.audit(actor_id,action,resource_id,metadata) VALUES($1,'commercial-experiment',$2,$3)",
      [user.id, input.id, JSON.stringify(input)],
    );
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
