import { shed } from "@/lib/shed-service";
import { failure } from "@/lib/security";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(await shed("slots"), {
      headers: { "Cache-Control": "public, s-maxage=20" },
    });
  } catch (e) {
    return failure(e);
  }
}
