import { visitor } from "@/lib/auth";
import { failure } from "@/lib/security";
import { workspaces, snapshotHistory } from "@/lib/workspace";
import { z } from "zod";
export async function GET(req: Request) {
  try {
    const user = await visitor(req);
    const params = new URL(req.url).searchParams;
    const id = params.get("review");
    const headers = { "cache-control": "private, no-store" };
    if (id) {
      const [workspace] = await workspaces(
        user,
        z.uuid().parse(id),
        undefined,
        true,
      );
      const comparison =
        workspace.commercial_model === "snapshot_v1" &&
        workspace.free_perspective &&
        workspace.reporting_period
          ? await snapshotHistory(user, String(workspace.id))
          : [];
      return Response.json(
        { workspace: { ...workspace, comparison } },
        { headers },
      );
    }
    const page = z.coerce
      .number()
      .int()
      .min(1)
      .max(1000000)
      .parse(params.get("page") || 1);
    const search = z
      .string()
      .trim()
      .max(160)
      .parse(params.get("q") || "");
    const filter = z
      .enum(["all", "progress", "completed"])
      .parse(params.get("filter") || "all");
    const rows = await workspaces(user, undefined, { page, filter, search });
    return Response.json(
      { rows: rows.slice(0, 10), hasNext: rows.length > 10 },
      { headers },
    );
  } catch (e) {
    return failure(e);
  }
}
