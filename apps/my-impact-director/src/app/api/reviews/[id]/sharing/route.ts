import { identity } from "@/lib/auth";
import { managePublication } from "@/lib/publication-sharing";
import { z } from "zod";
import { sameOrigin, failure, readJson, rateLimit } from "@/lib/security";
type Context = { params: Promise<{ id: string }> };
async function handle(req: Request, ctx: Context) {
  try {
    if (req.method !== "GET") sameOrigin(req);
    const user = await identity(req);
    if (req.method !== "GET")
      await rateLimit("publication-change:" + user.id, 30, 3600);
    const options =
      req.method !== "GET" &&
      req.headers.get("content-type")?.includes("application/json")
        ? z
            .object({
              email: z.email().max(254).optional(),
              ultimate: z.boolean().optional(),
            })
            .strict()
            .parse(await readJson(req, 1024))
        : {};
    const data = await managePublication(
      user,
      (await ctx.params).id,
      req.method as "GET" | "POST" | "DELETE",
      options,
    );
    return Response.json(data, {
      headers: { "cache-control": "private, no-store" },
    });
  } catch (e) {
    return failure(e);
  }
}
export { handle as GET, handle as POST, handle as DELETE };
