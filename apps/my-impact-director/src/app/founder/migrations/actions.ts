"use server";
import { revalidatePath } from "next/cache";
import { requireFounderPage } from "@/lib/founder-page";
import { prepareBrainstrustOwnerHandover } from "@/sie/lib/database";

export async function prepareOwnerHandover(_state: { link?: string; error?: string }, data: FormData) {
  await requireFounderPage("/founder/migrations");
  if (data.get("reviewed") !== "yes") return { error: "Confirm that you have reviewed the private preview first." };
  try {
    const token = await prepareBrainstrustOwnerHandover();
    revalidatePath("/founder/migrations");
    return { link: new URL(`/excellence/join/${token}`, process.env.APP_ORIGIN || "https://www.myimpactdirector.com").href };
  } catch {
    return { error: "The workspace is no longer staged, or an owner link could not be prepared." };
  }
}
