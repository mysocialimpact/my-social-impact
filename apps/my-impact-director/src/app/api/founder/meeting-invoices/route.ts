import { z } from "zod";
import { founder } from "@/lib/auth";
import { failure, readJson, sameOrigin } from "@/lib/security";
import { completeMeeting } from "@/lib/meeting-books";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    await founder(req);
    const { id } = z.object({ id: z.uuid() }).parse(await readJson(req));
    await completeMeeting(id);
    return Response.json({ queued: true });
  } catch (e) {
    return failure(e);
  }
}
