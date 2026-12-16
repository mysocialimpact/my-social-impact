import { z } from "zod";
import { identity } from "@/lib/auth";
import { query } from "@/lib/db";
import { AppError, failure, readJson, sameOrigin } from "@/lib/security";
import {
  readinessRecord,
  type RecordBook,
} from "@/components/workshop/readiness-record";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
type Saved = { revision: number; progress: RecordBook };
const requestBody = z.object({
  account: z.string().min(1),
  revision: z.number().int().nonnegative(),
  progress: readinessRecord,
});
async function accountId(req: Request) {
  const user = await identity(req);
  if (user.anonymous)
    throw new AppError(401, "Sign in to save your assessment.");
  return user.id;
}
export async function GET(req: Request) {
  try {
    const account = await accountId(req);
    const [saved] = await query<Saved>(
      "SELECT revision, progress FROM director.ai_readiness WHERE account_id = $1",
      [account],
    );
    return Response.json(
      { account, ...(saved ?? { revision: 0, progress: { results: [] } }) },
      { headers },
    );
  } catch (error) {
    return failure(error);
  }
}
export async function PUT(req: Request) {
  try {
    sameOrigin(req);
    const account = await accountId(req);
    const parsed = requestBody.safeParse(await readJson(req, 512_000));
    if (!parsed.success)
      throw new AppError(400, "Check your assessment answers.");
    const { revision, progress } = parsed.data;
    if (account !== parsed.data.account)
      throw new AppError(403, "Your signed-in account has changed.");
    const [saved] = await query<{ revision: number }>(
      revision === 0
        ? `INSERT INTO director.ai_readiness (account_id, revision, progress)
           VALUES ($1, 1, $2) ON CONFLICT DO NOTHING RETURNING revision`
        : `UPDATE director.ai_readiness SET progress = $2, revision = revision + 1
           WHERE account_id = $1 AND revision = $3 RETURNING revision`,
      revision === 0 ? [account, progress] : [account, progress, revision],
    );
    if (!saved)
      throw new AppError(
        409,
        "Your assessment was updated in another session.",
      );
    return Response.json(saved, { headers });
  } catch (error) {
    return failure(error);
  }
}
