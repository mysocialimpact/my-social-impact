import { identity } from "@/lib/auth";
import { customerHumanReview } from "@/lib/human-review";
import { AppError, failure } from "@/lib/security";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await identity(req);
    if (user.anonymous || !user.emailVerified)
      throw new AppError(403, "Verify your account to open your review.");
    return Response.json(
      {
        task: await customerHumanReview(
          user.id,
          z.uuid().parse((await params).id),
        ),
      },
      { headers: { "cache-control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
