import { appendFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

export async function deliverRehearsalEmail(message: RequestInit | undefined) {
  const outbox = process.env.MID_REHEARSAL_OUTBOX;
  if (process.env.NODE_ENV === "production" || !outbox ||
      process.env.APP_ORIGIN !== "http://localhost:3144" ||
      process.env.DATABASE_URL !== "postgresql://mid_validation_runtime@127.0.0.1:55417/mid_browser_synthetic" ||
      process.env.RESEND_API_KEY !== "synthetic-mail-only") {
    throw new Error("Synthetic rehearsal mail is local only.");
  }
  const email = JSON.parse(String(message?.body));
  if (!Array.isArray(email.to) || email.to.some((recipient: unknown) => typeof recipient !== "string" || !recipient.endsWith("@example.invalid"))) {
    throw new Error("Only synthetic recipients may use the local outbox.");
  }
  const id = randomUUID();
  await appendFile(outbox, JSON.stringify({ id, ...email }) + "\n", { mode: 0o600 });
  return Response.json({ id });
}
