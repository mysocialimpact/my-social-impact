import { agent, save, snapshot } from "@/lib/bi/store";
import { failure, readJson, AppError } from "@/lib/security";
const headers = { "cache-control": "private,no-store" };
export async function GET(req: Request) {
  try {
    await agent(req);
    return Response.json(
      await snapshot(new URL(req.url).searchParams.get("after"), true),
      { headers },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    return Response.json(
      await save(await agent(req), await readJson(req, 32000)),
      { headers },
    );
  } catch (e) {
    return failure(
      (e as { code?: string }).code === "23505"
        ? new AppError(409, "Duplicate record")
        : e,
    );
  }
}
