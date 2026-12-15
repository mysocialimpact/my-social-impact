import { isOnboardingTest } from "@/lib/onboarding-test";
import { recordReportEmailDelivery } from "./database";
import { deliverRehearsalEmail } from "../rehearsal-mail";

export async function notifyCompletedMaturity(reportId: string, verifiedEmail: string) {
  if (
    process.env.MID_EXCELLENCE_REPORT_EMAIL_ENABLED !== "true" ||
    process.env.EMAIL_ENABLED !== "true" ||
    !process.env.EMAIL_FROM ||
    !process.env.RESEND_API_KEY ||
    isOnboardingTest(verifiedEmail)
  ) return "not_configured";

  const transport = process.env.MID_REHEARSAL_OUTBOX
    ? (_url: string, config: RequestInit) => deliverRehearsalEmail(config)
    : fetch;
  const base = process.env.APP_ORIGIN || "https://www.myimpactdirector.com";
  const destination = new URL(`/excellence/reports/${reportId}`, base);
  const staff = process.env.MID_EXCELLENCE_NOTIFICATION_EMAIL;
  const deliveries = [
    {
      type: "respondent" as const,
      to: verifiedEmail,
      subject: "Your Social Impact Maturity Assessment is ready",
      text: `Open your report using your My Impact Director sign-in:\n\n${destination.href}`,
    },
    ...(staff ? [{
      type: "msi" as const,
      to: staff,
      subject: "A Social Impact Maturity Assessment is ready",
      text: `Review completed assessments in the founder workspace:\n\n${new URL("/excellence/staff", base).href}`,
    }] : []),
  ];

  const results = await Promise.all(deliveries.map(async ({ type, to, subject, text }) => {
    let providerId = "";
    try {
      const response = await transport("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "idempotency-key": `mid-excellence-${reportId}-${type}`,
        },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text }),
        signal: AbortSignal.timeout(5000),
      });
      if (response.ok) providerId = String((await response.json()).id || "");
    } catch {
      // Assessment completion stays available if delivery fails.
    }
    const status = providerId ? "sent" : "failed";
    await recordReportEmailDelivery({ reportId, recipientType: type, recipientEmail: to, status, providerId });
    return status;
  }));
  return results[0];
}
