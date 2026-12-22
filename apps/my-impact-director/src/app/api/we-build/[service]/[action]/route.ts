import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { workshopOwner, workshopProjects } from "@/lib/workshop-owner";
import { visitor } from "@/lib/auth";
import { AppError, failure, sameOrigin } from "@/lib/security";

export const maxDuration = 100;
export const dynamic = "force-dynamic";

// The Ideas Shed owns the conversation, brief, quote, calendar and payment.
// No MID credentials or server secrets cross this boundary.
const allowed = new Map<string, string[]>([
  ["GET pinky/conversation", []],
  ["POST pinky/conversation", []],
  ["DELETE pinky/conversation", []],
  ["POST pinky/brief-link", []],
  ["DELETE pinky/brief-link", []],
  ["POST pinky/handoff", []],
  ["POST pinky/transcribe", []],
  ["GET projects/availability", ["kind"]],
  ["GET projects/quote", ["slot", "promo"]],
  ["POST projects/book", []],
  ["POST projects/cancel", []],
  ["GET projects/progress", []],
  ["GET projects/session", ["id"]],
]);
type Context = { params: Promise<{ service: string; action: string }> };
const privateHeaders = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
  "X-Content-Type-Options": "nosniff",
};
async function relay(req: NextRequest, context: Context) {
  try {
    const { service, action } = await context.params;
    const route = service + "/" + action;
    const keys = allowed.get(req.method + " " + route);
    if (!keys) throw new AppError(404, "Unknown workshop request.");
    if (req.method !== "GET" || req.headers.has("origin")) sameOrigin(req);
    if (
      ["cross-site", "same-site"].includes(
        req.headers.get("sec-fetch-site") || "",
      )
    )
      throw new AppError(403, "Open We Build to continue.");
    const url = new URL("/api/" + route, "https://www.theideasshed.com");
    for (const key of keys) {
      const value = req.nextUrl.searchParams.get(key);
      if (value) url.searchParams.set(key, value);
    }
    const headers = new Headers({
      origin: url.origin,
      accept: "application/json",
      "x-ideas-shed-partner": "my-impact-director",
    });
    let body: ArrayBuffer | undefined;
    if (req.method === "POST" || route === "pinky/brief-link") {
      const voice = route === "pinky/transcribe";
      const type = voice ? "audio/wav" : "application/json";
      if (req.headers.get("content-type")?.split(";")[0] !== type)
        throw new AppError(415, "Unexpected request format.");
      const limit = voice
        ? 4320044
        : route === "pinky/conversation"
          ? 193024
          : route === "pinky/brief-link"
            ? 150
            : route === "pinky/handoff"
              ? 1200
              : 12000;
      if (Number(req.headers.get("content-length")) > limit)
        throw new AppError(413, "Please shorten your message.");
      const reader = req.body?.getReader();
      if (!reader) throw new AppError(400, "Please enter your message.");
      const chunks: Uint8Array[] = [];
      let length = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.length;
        if (length > limit) {
          await reader.cancel();
          throw new AppError(413, "Please shorten your message.");
        }
        chunks.push(value);
      }
      const bytes = new Uint8Array(length);
      let at = 0;
      for (const part of chunks) {
        bytes.set(part, at);
        at += part.length;
      }
      body = bytes.buffer;
      headers.set("content-type", type);
      if (voice)
        headers.set("x-pinky-clip", req.headers.get("x-pinky-clip") || "");
    }
    // Scope partner tokens to the verified MID session's account on this device.
    // Public calendar and quotes never need a cookie.
    const personal =
      action !== "availability" &&
      action !== "quote" &&
      action !== "brief-link";
    const user = personal
      ? await visitor(req).catch((e) => {
          if (e instanceof AppError && e.status === 401) return null;
          throw e;
        })
      : null;
    const scope =
      user && !user.anonymous
        ? createHash("sha256").update(user.id).digest("hex").slice(0, 24)
        : "guest";
    const account = user && !user.anonymous ? user.id : null;
    const expectedAccount = req.headers.get("x-workshop-account");
    if (expectedAccount !== null && expectedAccount !== (account ?? "guest"))
      throw new AppError(
        409,
        "Your sign-in has changed. Reload We Build to continue with the right project.",
      );
    const owner =
      service === "projects" && personal && account
        ? workshopOwner(account)
        : null;
    const oldOwner = req.cookies.get("shed-project-" + scope)?.value;
    const browserOwner =
      oldOwner && /^[0-9a-f]{64}$/.test(oldOwner) ? oldOwner : undefined;
    if (route === "projects/progress") {
      const token = owner || browserOwner;
      const history = token ? await workshopProjects(token) : { projects: [] };
      return NextResponse.json(history, { headers: privateHeaders });
    }
    const names =
      service === "pinky"
        ? ["shed-pinky"]
        : action === "book"
          ? ["shed-pinky", "shed-project"]
          : ["shed-project"];
    const cookie = personal
      ? names
          .flatMap((name) => {
            const value =
              name === "shed-project" && owner
                ? owner
                : req.cookies.get(name + "-" + scope)?.value;
            return value && /^[a-f0-9]{64}$/.test(value)
              ? [name + "=" + value]
              : [];
          })
          .join("; ")
      : "";
    // A visitor opening We Build (including a direct kickoff link) should
    // never consume a new Pinky session just to check for a previous one.
    if (
      req.method === "GET" &&
      route === "pinky/conversation" &&
      req.nextUrl.searchParams.get("resume") === "1" &&
      !cookie
    ) {
      return NextResponse.json(null, { headers: privateHeaders });
    }
    if (cookie) headers.set("cookie", cookie);
    const send = () =>
      fetch(url, {
        method: req.method,
        cache: "no-store",
        headers,
        body,
        redirect: "error",
        signal: AbortSignal.timeout(85000),
      });
    let reply = await send();
    // Old signed-in bookings used a browser token. Only retry a missing
    // reference, never a book request or an ambiguous provider failure.
    if (
      owner &&
      browserOwner &&
      browserOwner !== owner &&
      (action === "session" || action === "cancel") &&
      [400, 409].includes(reply.status)
    ) {
      const detail = await reply
        .clone()
        .json()
        .catch(() => null);
      if (
        /^Open this reservation in the browser|^This reservation belongs to another browser/.test(
          detail?.error ?? "",
        )
      ) {
        headers.set("cookie", "shed-project=" + browserOwner);
        reply = await send();
      }
    }
    if (!reply.headers.get("content-type")?.includes("application/json"))
      throw new Error("Unexpected workshop response");
    const result = NextResponse.json(await reply.json(), {
      status: reply.status,
      headers: privateHeaders,
    });
    const expected =
      route === "pinky/conversation"
        ? "shed-pinky"
        : route === "projects/book" && !owner
          ? "shed-project"
          : null;
    if (expected)
      for (const line of reply.headers.getSetCookie()) {
        const match = /^(shed-pinky|shed-project)=([a-f0-9]{64}|);/i.exec(line);
        const ttl = /;\s*Max-Age=(\d+)/i.exec(line);
        if (match?.[1] === expected && ttl)
          result.cookies.set(expected + "-" + scope, match[2], {
            httpOnly: true,
            secure: req.nextUrl.protocol === "https:",
            sameSite: "strict",
            path: "/api/we-build",
            maxAge: Math.min(
              Number(ttl[1]),
              expected === "shed-project" ? 2592000 : 86400,
            ),
          });
      }
    return result;
  } catch (error) {
    if (error instanceof AppError) return failure(error);
    return NextResponse.json(
      {
        error:
          "The Ideas Shed couldn’t be reached. Please retry. If you’ve paid, check the same reservation before trying another payment.",
      },
      { status: 503, headers: privateHeaders },
    );
  }
}
export { relay as GET, relay as POST, relay as DELETE };
