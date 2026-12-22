import { createHash, createHmac } from "node:crypto";
import { AppError } from "./security";
import { shed } from "./shed-service";
import type { ProjectRecord } from "@/components/workshop/progress";

// Partner ownership is an opaque capability. Never forward an account ID,
// email, MID session or the account-derived capability to the browser.
export function workshopOwner(
  account: string,
  secret = process.env.AUTH_SECRET,
) {
  if (!secret || !account)
    throw new AppError(
      503,
      "Please sign in again before opening your project.",
    );
  return createHmac("sha256", secret)
    .update("mid:workshop:v1\0" + account)
    .digest("hex");
}
export async function workshopProjects(owner: string) {
  return shed<{ projects: ProjectRecord[] }>("workshop-projects", {
    ownerHash: createHash("sha256").update(owner).digest("hex"),
  });
}
