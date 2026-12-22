import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentGame, slots, type Scores } from "@/lib/arcade";
import { query } from "@/lib/db";
import { browserRating } from "@/lib/arcade-browser-rating";
import {
  sameOrigin,
  readJson,
  AppError,
  failure,
  rateLimit,
} from "@/lib/security";
import { privateNetworkKey } from "@/lib/access";

const score = z.number().int().min(1).max(5);
const inputs = z.object({
  slot: z.enum(slots),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  action: z.enum(["status", "played", "rate", "reveal"]),
  scores: z
    .object({ Fun: score, Design: score, Creativity: score, Meaning: score })
    .strict()
    .optional(),
});
const reply = (data: unknown) =>
  NextResponse.json(data, {
    headers: { "Cache-Control": "private, no-store" },
  });
export async function POST(req: NextRequest) {
  try {
    sameOrigin(req);
    const { slot, sha256, action, scores } = inputs.parse(
      await readJson(req, 1500),
    );
    const release = currentGame(slot);
    if (release?.sha256 !== sha256)
      throw new AppError(404, "This game is unavailable.");
    if (release.ballot === "browser")
      return browserRating(req, slot, sha256, action, scores);
    const name = `mid_arcade_${slot}_${sha256.slice(0, 16)}`;
    const previous = req.cookies.get(name)?.value;
    const token =
      previous && /^[a-f0-9]{64}$/.test(previous)
        ? previous
        : randomBytes(32).toString("hex");
    const key = [
      createHash("sha256").update(token).digest("hex"),
      slot,
      sha256,
    ];
    if (action === "played" && !previous) {
      await rateLimit(`arcade-play:${privateNetworkKey(req)}`, 120, 3600);
    }
    if (action === "played") {
      await query(
        "INSERT INTO director.arcade_plays(token_hash,slot,sha256) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
        key,
      );
    }
    if (action === "rate") {
      if (!scores) throw new AppError(400, "Rate all four criteria.");
      // Freeze the first complete blind rating, including on concurrent retries.
      await query(
        "UPDATE director.arcade_plays SET scores=$4 WHERE token_hash=$1 AND slot=$2 AND sha256=$3 AND scores IS NULL",
        [...key, JSON.stringify(scores)],
      );
    }
    const [play] =
      previous || action === "played"
        ? await query<{ scores: Scores | null }>(
            "SELECT scores FROM director.arcade_plays WHERE token_hash=$1 AND slot=$2 AND sha256=$3",
            key,
          )
        : [];
    if (action === "reveal") {
      if (!play?.scores)
        throw new AppError(403, "Play and rate this release first.");
      const [release] = await query<{ creator: string }>(
        "SELECT creator FROM director.arcade_releases WHERE slot=$1 AND sha256=$2",
        [slot, sha256],
      );
      return reply({ creator: release.creator });
    }
    if (action === "rate" && !play)
      throw new AppError(403, "Play this release first.");
    const result = reply({ played: !!play, scores: play?.scores ?? null });
    if (action === "played")
      result.cookies.set(name, token, {
        httpOnly: true,
        secure: req.nextUrl.protocol === "https:",
        sameSite: "strict",
        path: "/api/arcade",
        maxAge: 60 * 60 * 24 * 90,
      });
    return result;
  } catch (error) {
    return failure(error);
  }
}
