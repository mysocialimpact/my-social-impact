import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { accessToken, EMAIL_COOKIE, localIdentity } from "@/lib/access";
import { query } from "@/lib/db";
import { identity, sessionCookie } from "@/lib/auth";
import { AppError } from "@/lib/security";
import { socialIdentity } from "@/lib/social-identity";
import { hasSocialCookie } from "@/lib/social-auth";
import { midSession } from "./database";

export function excellenceLogin(next: string) {
  return "/login?next=" + encodeURIComponent(next);
}

export function excellenceEnabled() {
  return process.env.MID_EXCELLENCE_ENABLED === "true";
}

export const currentUser = cache(async function currentUser() {
  if (!excellenceEnabled()) return null;
  const request = new Request(
    new URL("/excellence", process.env.APP_ORIGIN || "https://www.myimpactdirector.com"),
    { headers: await headers() },
  );
  const social = hasSocialCookie(request) ? await socialIdentity(request) : null;
  const passwordCookie = sessionCookie(request);
  const password = !social && passwordCookie
    ? await identity(request).catch((error: unknown) => {
        if (error instanceof AppError && error.status === 401) return null;
        throw error;
      })
    : null;
  const local = social || password ? null : await localIdentity(request);
  const actor = social || password || local;
  if (!actor || actor.anonymous || !actor.emailVerified) return null;

  // Follow only the established MID principal. No email lookup can select an Excellence account.
  const principal = local
    ? (await query<{ id: string }>(`SELECT root.id FROM director.users u
        JOIN director.users root ON root.id=COALESCE(u.canonical_owner_id,u.id)
        WHERE u.id=$1 AND u.retired_at IS NULL AND root.retired_at IS NULL`, [local.id]))[0]?.id
    : actor.id;
  const session = social
    ? /(?:^|;\s*)(?:__Secure-)?mid-auth\.session_token=([^;]+)/.exec(request.headers.get("cookie") || "")?.[1]
    : password ? passwordCookie : accessToken(request, EMAIL_COOKIE);
  if (!principal || !session) return null;
  const contextId = createHash("sha256").update(JSON.stringify(["mid-excellence", principal, session])).digest("hex");
  const user = await midSession("mid:" + principal, contextId, actor);
  return user && { ...user, email: actor.email.trim().toLowerCase() };
});

export async function requireClient(next = "/excellence/dashboard") {
  if (!excellenceEnabled()) notFound();
  const user = await currentUser();
  if (!user) redirect(excellenceLogin(next));
  if (user.active_context_type !== "account" || !user.organisation_id) notFound();
  return { ...user, organisation_id: user.organisation_id };
}
