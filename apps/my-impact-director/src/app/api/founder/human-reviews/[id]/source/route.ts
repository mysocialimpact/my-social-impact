import { founder } from "@/lib/auth";
import { specialistSource } from "@/lib/human-review";
import { pdfResponse } from "@/lib/pdf-response";
import { failure } from "@/lib/security";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const actor = await founder(req);
    return pdfResponse(
      await specialistSource(actor.id, z.uuid().parse((await params).id)),
    );
  } catch (e) {
    return failure(e);
  }
}
