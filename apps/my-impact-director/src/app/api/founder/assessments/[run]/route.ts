import { z } from "zod";
import { founder } from "@/lib/auth";
import {
  addLibraryNote,
  findingNote,
  inspectLibraryRun,
  libraryNotes,
} from "@/lib/founder-assessment-library";
import { paidPerspectiveScores } from "@/lib/paid-perspective-scores";
import { failure, readJson, sameOrigin } from "@/lib/security";
import { FRAMEWORKS } from "@/lib/rubric";

const input = z.discriminatedUnion("action", [
  z
    .object({ action: z.literal("inspect"), framework: z.enum(FRAMEWORKS) })
    .strict(),
  z
    .object({
      action: z.literal("note"),
      framework: z.enum(FRAMEWORKS),
      note: findingNote,
    })
    .strict(),
]);
export async function POST(
  request: Request,
  { params }: { params: Promise<{ run: string }> },
) {
  try {
    sameOrigin(request);
    const actor = await founder(request),
      run = z.uuid().parse((await params).run);
    const data = input.parse(await readJson(request));
    const headers = { "cache-control": "private, no-store" };
    if (data.action === "note") {
      await addLibraryNote(actor.id, run, data.framework, data.note);
      return Response.json({ saved: true }, { headers });
    }
    const selected = await inspectLibraryRun(
      actor.id,
      run,
      data.framework,
      "Opened saved results in Founder Assessment Library",
    );
    const notes = await libraryNotes(
      selected.report,
      run,
      data.framework,
      actor.id,
    );
    const scores = selected.paid
      ? paidPerspectiveScores(data.framework, selected.paid)
      : null;
    return Response.json({ ...selected, notes, scores }, { headers });
  } catch (error) {
    return failure(error);
  }
}
