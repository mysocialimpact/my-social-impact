import { groupOf } from "@/lib/challenge";
import { benchmark } from "@/lib/challenge-store";
export async function GET(req: Request) {
  try {
    return Response.json(
      await benchmark(groupOf(new URL(req.url).searchParams.get("group"))),
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
