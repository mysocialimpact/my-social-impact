import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { accessToken, EMAIL_COOKIE, localIdentity } from "@/lib/access";
import { midSession } from "./database";

export function excellenceLogin(next: string) {
  return "/login?next=" + encodeURIComponent(next);
}

export const currentUser = cache(async function currentUser() {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.DATABASE_URL !== "postgresql://127.0.0.1:55417/mid_browser_synthetic" ||
    process.env.SIE_FRESH_DATABASE_URL !== "postgresql://127.0.0.1:55417/sie_browser_synthetic" ||
    process.env.APP_ORIGIN !== "http://localhost:3144"
  ) return null;
  const request = new Request("http://localhost:3144/excellence", { headers: await headers() });
  const token = accessToken(request, EMAIL_COOKIE);
  if (!token) return null;
  const actor = await localIdentity(request);
  if (!actor || actor.anonymous || !actor.emailVerified) return null;
  // The original, authenticated session remains authoritative on every request.
  const contextId = createHash("sha256").update("excellence-session:" + token).digest("hex");
  return midSession("mid:" + actor.id, contextId, {email:actor.email, name:actor.name});
});

export async function requireClient(next = "/excellence/dashboard") {
  const user = await currentUser();
  if (!user) redirect(excellenceLogin(next));
  if (user.active_context_type !== "account" || !user.organisation_id) notFound();
  return user;
}
