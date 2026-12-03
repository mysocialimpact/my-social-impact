import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { founder } from "./auth";
import { AppError } from "./security";
export async function requireFounderPage(path: string) {
  const origin = process.env.APP_ORIGIN || "https://myimpactdirector.com";
  try {
    return await founder(
      new Request(new URL(path, origin), { headers: await headers() }),
    );
  } catch (e) {
    if (e instanceof AppError && e.status === 401)
      redirect("/login?next=" + encodeURIComponent(path));
    if (e instanceof AppError && e.status === 403) notFound();
    throw e;
  }
}
