import { after } from "next/server";
import { founder } from "@/lib/auth";
import {
  calibrationArtifacts,
  calibrationRequest,
  calibrationStatus,
  runDesignCalibration,
} from "@/lib/design-calibration";
import { failure, readJson, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 800;
const headers = { "cache-control": "private,no-store" };

export async function GET(req: Request) {
  try {
    await founder(req);
    const which = new URL(req.url).searchParams.get("case");
    if (which === "4g" || which === "boxwise")
      return Response.json(await calibrationArtifacts(which), { headers });
    return Response.json({ stages: await calibrationStatus() }, { headers });
  } catch (error) {
    return failure(error);
  }
}

export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const actor = await founder(req);
    const step = calibrationRequest.parse(await readJson(req));
    return Response.json(await runDesignCalibration(actor.id, step, after), {
      headers,
      status: 202,
    });
  } catch (error) {
    return failure(error);
  }
}
