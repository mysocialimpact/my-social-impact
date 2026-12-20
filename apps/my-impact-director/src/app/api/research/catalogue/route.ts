import { agent } from "@/lib/bi/store";
import { ingest } from "@/lib/bi/catalogue";
import { failure, readJson, AppError } from "@/lib/security";
export async function POST(req: Request) {
  try {
    const actor = await agent(req, true);
    return Response.json(await ingest(actor, await readJson(req, 500000)), {
      headers: { "cache-control": "private,no-store" },
    });
  } catch (e) {
    return failure(
      (e as { code?: string }).code === "23505"
        ? new AppError(409, "Duplicate catalogue identity")
        : e,
    );
  }
}
