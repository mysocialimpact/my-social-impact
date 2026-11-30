import { requireFounderPage } from "@/lib/founder-page";
import { Admin } from "@/components/admin";
import { assessmentStripeConfig } from "@/lib/assessment-stripe";
import { PageIntro } from "@/components/shell";
export const metadata = {
  robots: { index: false, follow: false },
  title: "Founder control centre",
};
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ feedback?: string; review?: string }>;
}) {
  const p = await searchParams;
  const next = new URLSearchParams();
  if (p.feedback) next.set("feedback", p.feedback);
  if (p.review) next.set("review", p.review);
  await requireFounderPage("/admin" + (next.size ? "?" + next : ""));
  return (
    <>
      <PageIntro label="Founder control centre" title="The useful overview." />
      <section className="section founder-workspace">
        <Admin
          assessmentSandbox={assessmentStripeConfig()?.live === false}
          feedback={p.feedback}
          review={p.review}
        />
      </section>
    </>
  );
}
