import { benchmark } from "@/lib/challenge-store";
export async function GET() {
  try {
    return Response.json(await benchmark(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
