import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { criteria, type Scores, type Slot } from "./arcade";
import { AppError } from "./security";

// This edition keeps its blind ballot in a first-party cookie. It creates no
// central votes. The MAC binds the play receipt and four scores to the release.
export function browserRating(
  req: NextRequest,
  slot: Slot,
  digest: string,
  action: "status" | "played" | "rate" | "reveal",
  submitted?: Scores,
) {
  const name = `mid_arcade_${slot}_${digest.slice(0, 16)}`;
  const previous = req.cookies.get(name)?.value;
  const secret = process.env.CRON_SECRET;
  if (!secret)
    throw new AppError(503, "Arcade ratings are temporarily unavailable.");
  const signature = (value: string) =>
    createHmac("sha256", secret)
      .update(`mid.arcade.browser.v1:${slot}:${digest}:${value}`)
      .digest();
  const cookie = /^(p|[1-5]{4})\.([a-f0-9]{64})$/.exec(previous ?? "");
  const receipt =
    cookie &&
    timingSafeEqual(signature(cookie[1]), Buffer.from(cookie[2], "hex"))
      ? cookie[1]
      : null;
  let ballot = receipt;
  if (action === "played" && !receipt) ballot = "p";
  if (action === "rate") {
    if (!receipt) throw new AppError(403, "Play this release first.");
    if (!submitted) throw new AppError(400, "Rate all four criteria.");
    if (receipt === "p")
      ballot = criteria.map((criterion) => submitted[criterion]).join("");
  }
  const scores =
    ballot && ballot !== "p"
      ? Object.fromEntries(
          criteria.map((criterion, index) => [
            criterion,
            Number(ballot[index]),
          ]),
        )
      : null;
  const headers = { "Cache-Control": "private, no-store" };
  if (action === "reveal") {
    if (!scores) throw new AppError(403, "Play and rate this release first.");
    const credits = JSON.parse(process.env.ARCADE_RELEASE_CREDITS || "{}");
    const creator = credits?.[digest];
    if (typeof creator !== "string" || !creator.trim())
      throw new AppError(
        503,
        "The creator credit is temporarily unavailable. Your rating is saved.",
      );
    return NextResponse.json({ creator: creator.trim() }, { headers });
  }
  const response = NextResponse.json({ played: !!ballot, scores }, { headers });
  if (ballot && ballot !== receipt)
    response.cookies.set(
      name,
      ballot + "." + signature(ballot).toString("hex"),
      {
        httpOnly: true,
        secure: req.nextUrl.protocol === "https:",
        sameSite: "strict",
        path: "/api/arcade",
        maxAge: 90 * 24 * 60 * 60,
      },
    );
  return response;
}
