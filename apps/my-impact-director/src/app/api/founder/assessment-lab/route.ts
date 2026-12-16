import { founder } from "@/lib/auth";
import { applyLabUpdate, labUpdate } from "@/lib/assessment-lab-data";
import { AppError, failure, readJson, sameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    const body = labUpdate.safeParse(await readJson(req, 2_000_000));
    if (!body.success) {
      const issue = body.error.issues[0];
      throw new AppError(
        400,
        `${issue.path.join(".") || "Record"}: ${issue.message}`,
      );
    }
    return Response.json(await applyLabUpdate(actor.id, body.data), {
      headers: { "cache-control": "private, no-store" },
    });
  } catch (error) {
    return failure(error);
  }
}
