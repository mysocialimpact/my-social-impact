import { exchange } from "@/lib/bi/byoi-auth";
import { rateLimit } from "@/lib/security";
export async function POST(req: Request) {
  const headers = { "Cache-Control": "no-store" };
  try {
    if (
      !req.headers
        .get("content-type")
        ?.startsWith("application/x-www-form-urlencoded") ||
      Number(req.headers.get("content-length")) > 8192
    )
      throw Error();
    await rateLimit(
      "byoi-token:" + (req.headers.get("x-vercel-forwarded-for") || "local"),
      60,
      60,
    );
    return Response.json(
      await exchange(new URLSearchParams(await req.text())),
      { headers },
    );
  } catch {
    return Response.json({ error: "invalid_grant" }, { status: 400, headers });
  }
}
